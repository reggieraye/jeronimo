import { contextBridge, ipcRenderer } from 'electron';
import type { Bridge } from '../shared/types';

const bridge: Bridge = {
  packs: () => ipcRenderer.invoke('packs'),
  profiles: () => ipcRenderer.invoke('profiles'),
  createProfile: (input) => ipcRenderer.invoke('createProfile', input),
  selectProfile: (id) => ipcRenderer.invoke('selectProfile', id),
  setLanguages: (id, languages) => ipcRenderer.invoke('setLanguages', id, languages),
  keyStatus: (id) => ipcRenderer.invoke('keyStatus', id),
  saveKeys: (id, keys) => ipcRenderer.invoke('saveKeys', id, keys),
  openExternal: (url) => ipcRenderer.invoke('openExternal', url),
};

contextBridge.exposeInMainWorld('jeronimo', bridge);
