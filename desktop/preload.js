// Lets the web app ask the desktop app for Google sign-in, or to wait for an emailed sign-in link (see main.js).
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('belongDesktop', {
  signIn: () => ipcRenderer.invoke('belong:sign-in'),
  linkStart: () => ipcRenderer.invoke('belong:link-start'),
  linkWait: () => ipcRenderer.invoke('belong:link-wait'),
  cancel: () => ipcRenderer.invoke('belong:sign-in-cancel')
});
