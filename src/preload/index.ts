import { contextBridge, ipcRenderer } from 'electron';
import type { Bridge } from '../shared/types';

const bridge: Bridge = {
  packs: () => ipcRenderer.invoke('packs'),
  pack: (code) => ipcRenderer.invoke('pack', code),
  profiles: () => ipcRenderer.invoke('profiles'),
  createProfile: (input) => ipcRenderer.invoke('createProfile', input),
  selectProfile: (id) => ipcRenderer.invoke('selectProfile', id),
  placementsTaken: (id) => ipcRenderer.invoke('placementsTaken', id),
  removeProfile: (id) => ipcRenderer.invoke('removeProfile', id),
  setEnrollments: (id, enrollments) => ipcRenderer.invoke('setEnrollments', id, enrollments),
  updatePreferences: (id, changes) => ipcRenderer.invoke('updatePreferences', id, changes),
  chooseFolder: () => ipcRenderer.invoke('chooseFolder'),
  study: (id, code) => ipcRenderer.invoke('study', id, code),
  progress: (id) => ipcRenderer.invoke('progress', id),
  saveProgress: (id, code, sectionId, position, finished) => ipcRenderer.invoke('saveProgress', id, code, sectionId, position, finished),
  beginAtLevel: (id, code, level) => ipcRenderer.invoke('beginAtLevel', id, code, level),
  beginAtSection: (id, code, sectionId) => ipcRenderer.invoke('beginAtSection', id, code, sectionId),
  placementStart: (id, code) => ipcRenderer.invoke('placementStart', id, code),
  openPlacement: (id, code) => ipcRenderer.invoke('openPlacement', id, code),
  answerPlacement: (id, test, answer) => ipcRenderer.invoke('answerPlacement', id, test, answer),
  repeatPlacement: (id, test, level, index, audio) => ipcRenderer.invoke('repeatPlacement', id, test, level, index, audio),
  finishPlacement: (id, test) => ipcRenderer.invoke('finishPlacement', id, test),
  reviewSession: (id, code) => ipcRenderer.invoke('reviewSession', id, code),
  answerReview: (id, code, itemId, skill, answer, responseMs, record) =>
    ipcRenderer.invoke('answerReview', id, code, itemId, skill, answer, responseMs, record),
  endSession: (id) => ipcRenderer.invoke('endSession', id),
  exportData: (id) => ipcRenderer.invoke('exportData', id),
  languagesWithWork: (id) => ipcRenderer.invoke('languagesWithWork', id),
  restoreData: () => ipcRenderer.invoke('restoreData'),
  keyStatus: (id) => ipcRenderer.invoke('keyStatus', id),
  saveKeys: (id, keys) => ipcRenderer.invoke('saveKeys', id, keys),
  sponsorship: (id) => ipcRenderer.invoke('sponsorship', id),
  sponsorshipTold: (id) => ipcRenderer.invoke('sponsorshipTold', id),
  tryKey: (service, choice) => ipcRenderer.invoke('tryKey', service, choice),
  scores: (id) => ipcRenderer.invoke('scores', id),
  spending: (id) => ipcRenderer.invoke('spending', id),
  speak: (id, code, text, turn) => ipcRenderer.invoke('speak', id, code, text, turn),
  answers: (id, code, sectionId) => ipcRenderer.invoke('answers', id, code, sectionId),
  submitAnswers: (id, code, sectionId, answers) => ipcRenderer.invoke('submitAnswers', id, code, sectionId, answers),
  gradeWaiting: (id, code, sectionId) => ipcRenderer.invoke('gradeWaiting', id, code, sectionId),
  conversation: (id, code, sectionId) => ipcRenderer.invoke('conversation', id, code, sectionId),
  startConversation: (id, code, sectionId) => ipcRenderer.invoke('startConversation', id, code, sectionId),
  say: (id, conversation, audio) => ipcRenderer.invoke('say', id, conversation, audio),
  endConversation: (id, conversation) => ipcRenderer.invoke('endConversation', id, conversation),
  trySentence: (id, code, sentence, audio) => ipcRenderer.invoke('trySentence', id, code, sentence, audio),
  microphone: () => ipcRenderer.invoke('microphone'),
  disputeGrade: (id, code, sectionId, attemptId) => ipcRenderer.invoke('disputeGrade', id, code, sectionId, attemptId),
  openExternal: (url) => ipcRenderer.invoke('openExternal', url),
};

contextBridge.exposeInMainWorld('jeronimo', bridge);

// The page leaves room for the window's own buttons where they stand on it, as on a Mac.
window.addEventListener('DOMContentLoaded', () => {
  document.documentElement.dataset['platform'] = process.platform;
});
