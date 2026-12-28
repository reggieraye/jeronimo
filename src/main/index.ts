import { app, BrowserWindow, dialog, ipcMain, Menu, nativeImage, net, protocol, safeStorage, session, shell, systemPreferences } from 'electron';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { autoUpdater } from 'electron-updater';
import { PackShelf, resolvePicture } from './packs';
import { Store } from './store';
import { KeyVault } from './keys';
import { Engine } from './engine';
import { backupProfile, exportProfile, restoreProfile } from './export';
import { Services } from './services';
import { ServiceError } from './services/types';
import { speakerFor, Speech } from './audio';
import { Assessor } from './assess';
import { Conversations } from './conversation';
import { Placements } from './placement';
import { prepareRecordings } from './trial';
import { createHash, randomUUID } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { SPONSORSHIP_ENDS, type Sponsorship } from '../shared/sponsorship';
import { SERVICES } from '../shared/types';
import { scores } from './scores';
import { Recordings } from './recordings';
import { checkGrading, checkVoices } from './checks';
import { checkConversation } from './rehearsal';
import type { LevelName } from '../shared/levels';
import type { Enrollment, KeyChoice, KeyEntry, NewProfile, PlacementAnswer, Position, Preferences, Service, Skill, Spoken } from '../shared/types';

const devUrl = process.env['ELECTRON_RENDERER_URL'];
/** `electron . --check=grading`, `--check=voices` or `--check=conversation` writes a report, opens it, and quits. */
const check = process.argv.find((a) => a.startsWith('--check='))?.slice('--check='.length);
const packsRoot = join(app.getAppPath(), 'packs');

// Pack files reach the interface through pack://, and recordings made for the learner through audio://.
protocol.registerSchemesAsPrivileged([
  { scheme: 'pack', privileges: { standard: true, secure: true, supportFetchAPI: true } },
  { scheme: 'audio', privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true, corsEnabled: true } },
]);

let about: BrowserWindow | null = null;

/**
 * Shows what Reggie wrote about the app. It is the page the app is downloaded from,
 * so the two never differ, with the download button taken away.
 */
function showAbout(): void {
  if (about) return about.focus();
  about = new BrowserWindow({
    width: 820,
    height: 860,
    minWidth: 480,
    minHeight: 480,
    backgroundColor: '#F5ECD3',
    title: 'About Jeronimo',
    webPreferences: { contextIsolation: true, sandbox: true, nodeIntegration: false },
  });
  about.on('closed', () => (about = null));
  // A link opens in the user's browser, and the window never leaves its page.
  about.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('https://')) void shell.openExternal(url);
    return { action: 'deny' };
  });
  about.webContents.on('will-navigate', (event, url) => {
    event.preventDefault();
    if (url.startsWith('https://')) void shell.openExternal(url);
  });
  about.webContents.on('did-finish-load', () => void about?.webContents.insertCSS('.download { display: none; }'));
  void about.loadFile(join(app.getAppPath(), 'site', 'index.html'));
}

function createWindow(): void {
  const window = new BrowserWindow({
    width: 1280,
    height: 860,
    minWidth: 960,
    minHeight: 640,
    backgroundColor: '#F5ECD3',
    title: 'Jeronimo',
    // On a Mac the page runs to the top of the window, and the window's buttons stand on it.
    ...(process.platform === 'darwin' ? { titleBarStyle: 'hiddenInset' as const, trafficLightPosition: { x: 20, y: 20 } } : {}),
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      sandbox: true,
      nodeIntegration: false,
    },
  });

  // Links never navigate the app window; they open in the user's browser.
  window.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('https://')) void shell.openExternal(url);
    return { action: 'deny' };
  });
  window.webContents.on('will-navigate', (event, url) => {
    if (devUrl && url.startsWith(devUrl)) return;
    event.preventDefault();
  });

  if (devUrl) void window.loadURL(devUrl);
  else void window.loadFile(join(__dirname, '../renderer/index.html'));
}

const trialFolder = join(process.resourcesPath, 'trial');

void app.whenReady().then(() => {
  // The app updates itself and says nothing. At launch it asks whether a newer version has been released,
  // downloads it in the background, and becomes it when the learner next quits. Nothing about the learner is sent.
  // Without the network, or with no newer version, nothing happens.
  if (app.isPackaged) {
    autoUpdater.autoInstallOnAppQuit = true;
    autoUpdater.on('error', () => undefined);
    void autoUpdater.checkForUpdates().catch(() => undefined);
  }

  protocol.handle('pack', (request) => {
    const url = new URL(request.url);
    // A page of many pictures asks for small copies, as ?w=640.
    const width = Number(url.searchParams.get('w'));
    const found = resolvePicture(packsRoot, join(url.hostname, decodeURIComponent(url.pathname)), width || undefined);
    if (!found) return new Response('Not found', { status: 404 });
    const { file } = found;
    // The app carries its small copies. From the repository each is made once and kept beside the learner's data.
    if (!found.small && !file.endsWith('.avif') && width >= 80 && width <= 1600) {
      const folder = join(app.getPath('userData'), 'small-pictures');
      const small = join(folder, `${createHash('sha1').update(`${file}:${statSync(file).mtimeMs}:${width}`).digest('hex')}.jpg`);
      if (!existsSync(small)) {
        const picture = nativeImage.createFromPath(file);
        if (picture.isEmpty() || picture.getSize().width <= width) return net.fetch(pathToFileURL(file).toString());
        mkdirSync(folder, { recursive: true });
        writeFileSync(small, picture.resize({ width, quality: 'best' }).toJPEG(82));
      }
      return net.fetch(pathToFileURL(small).toString());
    }
    return net.fetch(pathToFileURL(file).toString());
  });

  const store = new Store(join(app.getPath('userData'), 'jeronimo.sqlite'));
  const vault = new KeyVault(join(app.getPath('userData'), 'keys.bin'), {
    available: () => safeStorage.isAsyncEncryptionAvailable(),
    encrypt: (plain) => safeStorage.encryptStringAsync(plain),
    decrypt: async (data) => (await safeStorage.decryptStringAsync(data)).result,
  });

  // Packs are read once at launch. They are plain files, so a restart picks up any change.
  // Every language is known at once, without its lessons. The engine and the services see whole the languages that some
  // learner has added, and each is read from disk the first time it is wanted.
  const shelf = new PackShelf(packsRoot);
  const packs = () => shelf.wholeOf(store.profiles().flatMap((p) => p.enrollments.map((e) => e.code)));
  const engine = new Engine(store, packs);
  // This copy of the app has a name made at random, by which the relay counts what it uses.
  const installation = store.appState('installation') ?? randomUUID();
  store.setAppState('installation', installation);
  const relayFile = join(app.getAppPath(), 'relay.json');
  const relayUrl = (process.env['JERONIMO_RELAY'] ?? (existsSync(relayFile) ? (JSON.parse(readFileSync(relayFile, 'utf8')) as { url?: string }).url : '') ?? '').replace(/\/+$/, '');
  const services = new Services(store, vault, fetch, () => new Date(), relayUrl ? { url: relayUrl, installation } : undefined);
  const speech = new Speech(join(app.getPath('userData'), 'audio'), services, join(trialFolder, 'audio'));
  const recordings = new Recordings(join(app.getPath('userData'), 'recordings'));
  const conversations = new Conversations(store, packs, services, speech, recordings, engine);
  const placements = new Placements(store, packs, services, conversations);
  const assessor = new Assessor(store, packs, services, engine);

  if (check) {
    void (async () => {
      try {
        if (check === 'recordings') {
          const owner = store.current();
          if (owner === null) throw new Error('Recordings are made with the keys of a profile, and there is none');
          console.log(await prepareRecordings(join(app.getAppPath(), 'trial'), owner, services, shelf.all().filter((p) => p.sections.length > 0)));
          store.close();
          return app.exit(0);
        }
        const context = { store, services, vault, fetcher: fetch, packs: shelf.all(), packsRoot, folder: join(app.getPath('userData'), 'checks') };
        const report = await (check === 'voices' ? checkVoices(context) : check === 'conversation' ? checkConversation(context) : checkGrading(context));
        console.log(`Report: ${report}`);
        await shell.openPath(report);
      } catch (error) {
        console.error(error instanceof Error ? error.message : error);
        process.exitCode = 1;
      }
      store.close();
      app.exit(Number(process.exitCode ?? 0));
    })();
    return;
  }

  recordings.sweep(store.recordings());

  // The microphone is the one thing the interface may ask the system for.
  session.defaultSession.setPermissionRequestHandler((_contents, permission, allow, details) => {
    allow(permission === 'media' && 'mediaTypes' in details && (details.mediaTypes ?? []).every((type) => type === 'audio'));
  });

  protocol.handle('audio', (request) => {
    const { hostname, pathname } = new URL(request.url);
    const name = pathname.slice(1);
    const audio = hostname === 'own' ? recordings.file(name) : speech.file(name);
    if (!audio) return new Response('Not found', { status: 404 });
    return new Response(new Uint8Array(audio), {
      headers: {
        'content-type': name.endsWith('.wav') ? 'audio/wav' : 'audio/mpeg',
        'content-length': String(audio.length),
        'access-control-allow-origin': '*',
      },
    });
  });
  const chooseFolder = async (sender: Electron.WebContents, title: string): Promise<string | null> => {
    const window = BrowserWindow.fromWebContents(sender);
    const options: Electron.OpenDialogOptions = { title, properties: ['openDirectory', 'createDirectory'] };
    const result = window ? await dialog.showOpenDialog(window, options) : await dialog.showOpenDialog(options);
    return result.canceled ? null : (result.filePaths[0] ?? null);
  };

  // The pages outside a course are given every language without its lessons. A course is given whole when it is opened.
  ipcMain.handle('packs', () => shelf.light());
  ipcMain.handle('pack', (_e, code: string) => shelf.whole(code) ?? null);
  ipcMain.handle('study', (_e, id: number, code: string) => engine.study(id, code, new Date()));
  ipcMain.handle('progress', (_e, id: number) =>
    Object.fromEntries(store.profile(id).enrollments.map((e) => [e.code, shelf.light().some((p) => p.manifest.code === e.code) ? engine.progress(id, e.code) : 0])),
  );
  ipcMain.handle('saveProgress', (_e, id: number, code: string, sectionId: string, position: Position, finished: boolean) =>
    engine.saveProgress(id, code, sectionId, position, finished, new Date()),
  );
  ipcMain.handle('beginAtLevel', (_e, id: number, code: string, level: LevelName) => engine.beginAtLevel(id, code, level));
  ipcMain.handle('beginAtSection', (_e, id: number, code: string, sectionId: string) => engine.beginAtSection(id, code, sectionId, new Date()));
  ipcMain.handle('placementStart', (_e, id: number, code: string) => placements.start(id, code));
  ipcMain.handle('openPlacement', (_e, id: number, code: string) => placements.open(id, code, new Date()));
  ipcMain.handle('answerPlacement', (_e, id: number, test: number, answer: PlacementAnswer) => placements.answer(id, test, answer));
  ipcMain.handle('repeatPlacement', (_e, id: number, test: number, level: LevelName, index: number, audio: Uint8Array) =>
    placements.repeat(id, test, level, index, Buffer.from(audio)),
  );
  ipcMain.handle('finishPlacement', (_e, id: number, test: number) => placements.finish(id, test, new Date()));
  ipcMain.handle('reviewSession', (_e, id: number, code: string) => engine.reviewSession(id, code, new Date()));
  ipcMain.handle(
    'answerReview',
    (_e, id: number, code: string, itemId: string, skill: Skill, answer: string, responseMs: number, record: boolean) =>
      engine.answer(id, code, itemId, skill, answer, responseMs, record, new Date()),
  );
  ipcMain.handle('endSession', (_e, id: number) => {
    try {
      backupProfile(store, id, new Date(), recordings.folder);
    } catch (error) {
      // A backup folder that has gone missing must not stop the learner from studying.
      console.error('Backup failed:', error);
    }
  });
  ipcMain.handle('languagesWithWork', (_e, id: number) => store.languagesWithWork(id));
  ipcMain.handle('exportData', async (event, id: number) => {
    const parent = await chooseFolder(event.sender, 'Choose where to save your coursework');
    if (!parent) return null;
    const now = new Date();
    const folder = join(parent, `Jeronimo export ${now.toISOString().slice(0, 10)}`);
    exportProfile(store, id, folder, now, recordings.folder);
    return folder;
  });
  ipcMain.handle('restoreData', async (event) => {
    const folder = await chooseFolder(event.sender, 'Choose a Jeronimo export or backup');
    return folder ? restoreProfile(store, folder, recordings.folder) : null;
  });
  ipcMain.handle('profiles', () => ({ profiles: store.profiles(), current: store.current() }));
  ipcMain.handle('createProfile', (_e, input: NewProfile) => store.createProfile(input));
  ipcMain.handle('selectProfile', (_e, id: number) => store.setCurrent(id));
  ipcMain.handle('placementsTaken', (_e, id: number) => store.placedLanguages(id));
  ipcMain.handle('removeProfile', async (_e, id: number) => {
    store.deleteProfile(id);
    await vault.forget(id);
    recordings.sweep(store.recordings());
  });
  ipcMain.handle('setEnrollments', (_e, id: number, enrollments: Enrollment[]) => store.setEnrollments(id, enrollments));
  ipcMain.handle('updatePreferences', (_e, id: number, changes: Partial<Preferences>) => store.updatePreferences(id, changes));
  ipcMain.handle('chooseFolder', (event) => chooseFolder(event.sender, 'Choose a folder'));
  ipcMain.handle('keyStatus', (_e, id: number) => vault.status(id));
  ipcMain.handle('saveKeys', (_e, id: number, keys: KeyEntry) => vault.save(id, keys));
  ipcMain.handle('sponsorship', async (_e, id: number | null): Promise<Sponsorship | null> => {
    if (!relayUrl) return null;
    const relying = id === null ? true : (await Promise.all(SERVICES.map((service) => services.relies(id, service)))).some(Boolean);
    return {
      relying,
      ended: new Date() >= SPONSORSHIP_ENDS,
      spent: id === null ? 0 : store.spentByRelay(id),
      told: id !== null && store.parameter(id, 'sponsorshipEndTold', false),
    };
  });
  ipcMain.handle('sponsorshipTold', (_e, id: number) => store.setParameter(id, 'sponsorshipEndTold', true));
  ipcMain.handle('tryKey', (_e, service: Service, choice: KeyChoice) => services.tryKey(service, choice));
  ipcMain.handle('scores', (_e, id: number) => scores(store, packs(), id));
  ipcMain.handle('spending', (_e, id: number) => services.spent(id));
  ipcMain.handle('speak', async (_e, id: number, code: string, text: string, turn: number): Promise<Spoken> => {
    const pack = shelf.whole(code);
    if (!pack) throw new Error(`No language pack "${code}"`);
    const variant = store.profile(id).enrollments.find((e) => e.code === code)?.variant ?? null;
    const voice = speakerFor(pack, variant, text, turn);
    if (!voice) return { problem: 'This language has no speakers yet.' };
    try {
      return { url: `audio://recording/${await speech.speak(id, voice, text)}`, speaker: voice.name, accent: voice.accent };
    } catch (error) {
      if (error instanceof ServiceError) return { problem: error.message };
      throw error;
    }
  });
  ipcMain.handle('answers', (_e, id: number, code: string, sectionId: string) => assessor.answers(id, code, sectionId));
  ipcMain.handle('submitAnswers', (_e, id: number, code: string, sectionId: string, given: Record<string, string>) =>
    assessor.submit(id, code, sectionId, given, new Date()),
  );
  ipcMain.handle('gradeWaiting', (_e, id: number, code: string, sectionId: string) => assessor.gradeWaiting(id, code, sectionId, new Date()));
  ipcMain.handle('conversation', (_e, id: number, code: string, sectionId: string) => conversations.latest(id, code, sectionId));
  ipcMain.handle('startConversation', (_e, id: number, code: string, sectionId: string) => conversations.start(id, code, sectionId, new Date()));
  ipcMain.handle('say', (_e, id: number, conversation: number, audio: Uint8Array) => conversations.say(id, conversation, Buffer.from(audio), new Date()));
  ipcMain.handle('endConversation', (_e, id: number, conversation: number) => conversations.end(id, conversation, new Date()));
  ipcMain.handle('trySentence', (_e, id: number, code: string, sentence: string, audio: Uint8Array) =>
    conversations.trySentence(id, code, sentence, Buffer.from(audio)),
  );
  ipcMain.handle('microphone', () =>
    // Chromium's stand-in for a microphone, used in trials of the interface, needs no permission.
    process.platform === 'darwin' && !app.commandLine.hasSwitch('use-fake-device-for-media-stream')
      ? systemPreferences.askForMediaAccess('microphone')
      : true,
  );
  ipcMain.handle('disputeGrade', (_e, id: number, code: string, sectionId: string, attemptId: number) =>
    assessor.dispute(id, code, sectionId, attemptId),
  );
  ipcMain.handle('openExternal', async (_e, url: string) => {
    if (typeof url === 'string' && url.startsWith('https://')) await shell.openExternal(url);
  });

  // Only the commands that mean something here. Reloading and the developer tools are for a run from source.
  const edit: Electron.MenuItemConstructorOptions = { role: 'editMenu' };
  const view: Electron.MenuItemConstructorOptions = { label: 'View', submenu: [{ role: 'togglefullscreen' }, ...(app.isPackaged ? [] : ([{ role: 'reload' }, { role: 'toggleDevTools' }] as const))] };
  // The menu that bears the app's name is written out, so that it reads "Jeronimo" in a run from source as well.
  const named: Electron.MenuItemConstructorOptions = {
    label: 'Jeronimo',
    submenu: [
      { label: 'About Jeronimo', click: showAbout },
      { type: 'separator' },
      { role: 'services' },
      { type: 'separator' },
      { role: 'hide', label: 'Hide Jeronimo' },
      { role: 'hideOthers' },
      { role: 'unhide' },
      { type: 'separator' },
      { role: 'quit', label: 'Quit Jeronimo' },
    ],
  };
  // On a Mac the menus stand in the bar at the top of the screen, where every app has them. On Windows they would be a
  // row of words inside the app's own window, and they offer a learner nothing, so the packaged app has none there.
  // Copy, paste, and undo answer to their keys in a field all the same.
  if (process.platform !== 'darwin' && app.isPackaged) Menu.setApplicationMenu(null);
  else Menu.setApplicationMenu(Menu.buildFromTemplate([...(process.platform === 'darwin' ? [named] : []), edit, view, { role: 'windowMenu' }]));

  createWindow();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
  app.on('will-quit', () => store.close());
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
