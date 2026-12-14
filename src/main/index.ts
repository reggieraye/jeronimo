import { app, BrowserWindow, ipcMain, net, protocol, safeStorage, shell } from 'electron';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { loadPacks, resolvePackFile } from './packs';
import { Store } from './store';
import { KeyVault } from './keys';
import type { KeyEntry, NewProfile } from '../shared/types';

const devUrl = process.env['ELECTRON_RENDERER_URL'];
const packsRoot = join(app.getAppPath(), 'packs');

// Pack files (artwork now, audio later) reach the interface through pack://.
protocol.registerSchemesAsPrivileged([
  { scheme: 'pack', privileges: { standard: true, secure: true, supportFetchAPI: true } },
]);

function createWindow(): void {
  const window = new BrowserWindow({
    width: 1280,
    height: 860,
    minWidth: 960,
    minHeight: 640,
    backgroundColor: '#F5ECD3',
    title: 'Jeronimo',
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

  ipcMain.handle('packs', () => loadPacks(packsRoot));
  ipcMain.handle('profiles', () => ({ profiles: store.profiles(), current: store.current() }));
  ipcMain.handle('createProfile', (_e, input: NewProfile) => store.createProfile(input));
  ipcMain.handle('selectProfile', (_e, id: number) => store.setCurrent(id));
  ipcMain.handle('setLanguages', (_e, id: number, languages: string[]) => store.setLanguages(id, languages));
  ipcMain.handle('keyStatus', (_e, id: number) => vault.status(id));
  ipcMain.handle('saveKeys', (_e, id: number, keys: KeyEntry) => vault.save(id, keys));
  ipcMain.handle('openExternal', async (_e, url: string) => {
    if (typeof url === 'string' && url.startsWith('https://')) await shell.openExternal(url);
  });

  createWindow();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
  app.on('will-quit', () => store.close());
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
