// Gives the web app one way to ask the desktop app for Google sign-in (see signIn in main.js).
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('belongDesktop', {
  signIn: () => ipcRenderer.invoke('belong:sign-in'),
  cancel: () => ipcRenderer.invoke('belong:sign-in-cancel')
});
