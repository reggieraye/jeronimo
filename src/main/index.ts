import { app, BrowserWindow, dialog, ipcMain, Menu, net, protocol, safeStorage, session, shell, systemPreferences } from 'electron';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { loadPacks, resolvePackFile } from './packs';
import { Store } from './store';
import { KeyVault } from './keys';
import { Engine } from './engine';
import { backupProfile, exportProfile, restoreProfile } from './export';
import { Services } from './services';
import { ServiceError } from './services/types';
import { speakers, Speech } from './audio';
import { Assessor } from './assess';
import { Conversations } from './conversation';
import { Placements } from './placement';
import { prepareTrial, Trial, TRIAL_LIMIT } from './trial';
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

// The trial keeps its data apart, so that it never touches the files of an app run from source.
if (app.isPackaged) app.setPath('userData', join(app.getPath('appData'), 'Jeronimo Trial'));
const trialFolder = join(process.resourcesPath, 'trial');

void app.whenReady().then(() => {
  protocol.handle('pack', (request) => {
    const url = new URL(request.url);
    const file = resolvePackFile(packsRoot, join(url.hostname, decodeURIComponent(url.pathname)));
    if (!file) return new Response('Not found', { status: 404 });
    return net.fetch(pathToFileURL(file).toString());
  });

  const store = new Store(join(app.getPath('userData'), 'jeronimo.sqlite'));
  const vault = new KeyVault(join(app.getPath('userData'), 'keys.bin'), {
    available: () => safeStorage.isAsyncEncryptionAvailable(),
    encrypt: (plain) => safeStorage.encryptStringAsync(plain),
    decrypt: async (data) => (await safeStorage.decryptStringAsync(data)).result,
  });

  // Packs are read once at launch. They are plain files, so a restart picks up any change.
  const packs = loadPacks(packsRoot);
  const engine = new Engine(store, () => packs);
  const services = new Services(store, vault, fetch);
  const trial = new Trial(join(trialFolder, 'trial.bin'));
  const speech = new Speech(join(app.getPath('userData'), 'audio'), services, join(trialFolder, 'audio'));
  const recordings = new Recordings(join(app.getPath('userData'), 'recordings'));
  const conversations = new Conversations(store, () => packs, services, speech, recordings, engine);
  const placements = new Placements(store, () => packs, services, conversations);
  const assessor = new Assessor(store, () => packs, services, engine);

  if (check) {
    void (async () => {
      try {
        if (check === 'trial') {
          const code = process.argv.find((a) => a.startsWith('--code='))?.slice('--code='.length) ?? '';
          const owner = store.current();
          if (!code || owner === null) throw new Error('A trial needs --code=... and a profile with keys');
          console.log(await prepareTrial(join(app.getAppPath(), 'trial'), code, owner, vault, services, packs.filter((p) => ['es', 'fr'].includes(p.manifest.code))));
          store.close();
          return app.exit(0);
        }
        const context = { store, services, vault, fetcher: fetch, packs, packsRoot, folder: join(app.getPath('userData'), 'checks') };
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

  ipcMain.handle('packs', () => packs);
  ipcMain.handle('study', (_e, id: number, code: string) => engine.study(id, code, new Date()));
  ipcMain.handle('progress', (_e, id: number) =>
    Object.fromEntries(store.profile(id).enrollments.map((e) => [e.code, packs.some((p) => p.manifest.code === e.code) ? engine.progress(id, e.code) : 0])),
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
  ipcMain.handle('setEnrollments', (_e, id: number, enrollments: Enrollment[]) => store.setEnrollments(id, enrollments));
  ipcMain.handle('updatePreferences', (_e, id: number, changes: Partial<Preferences>) => store.updatePreferences(id, changes));
  ipcMain.handle('chooseFolder', (event) => chooseFolder(event.sender, 'Choose a folder'));
  ipcMain.handle('keyStatus', (_e, id: number) => vault.status(id));
  ipcMain.handle('saveKeys', (_e, id: number, keys: KeyEntry) => vault.save(id, keys));
  ipcMain.handle('trialOffered', () => trial.offered());
  ipcMain.handle('tryTrial', (_e, code: string) => trial.open(code) !== null);
  ipcMain.handle('useTrial', async (_e, id: number, code: string) => {
    const keys = trial.open(code);
    if (!keys) throw new Error('That code is not right.');
    await vault.save(id, keys);
    return store.updatePreferences(id, { monthlyLimit: TRIAL_LIMIT });
  });
  ipcMain.handle('tryKey', (_e, service: Service, choice: KeyChoice) => services.tryKey(service, choice));
  ipcMain.handle('scores', (_e, id: number) => scores(store, packs, id));
  ipcMain.handle('spending', (_e, id: number) => services.spent(id));
  ipcMain.handle('speak', async (_e, id: number, code: string, text: string, turn: number): Promise<Spoken> => {
    const pack = packs.find((p) => p.manifest.code === code);
    if (!pack) throw new Error(`No language pack "${code}"`);
    const variant = store.profile(id).enrollments.find((e) => e.code === code)?.variant ?? null;
    const voices = speakers(pack, variant);
    const voice = voices[turn % voices.length];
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
  Menu.setApplicationMenu(Menu.buildFromTemplate([...(process.platform === 'darwin' ? [{ role: 'appMenu' as const }] : []), edit, view, { role: 'windowMenu' }]));

  createWindow();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
  app.on('will-quit', () => store.close());
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
