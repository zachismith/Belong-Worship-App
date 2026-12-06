// Belong desktop app: shows the web app (copied into ./web at build time) in its own window.
// Files are served from a private belong:// address so songs saved in the app stay put between launches.
const { app, BrowserWindow, protocol, net, shell, Menu } = require('electron');
const path = require('path');
const { pathToFileURL } = require('url');

const WEB = path.join(__dirname, 'web');
const START = 'belong://app/index.html';

protocol.registerSchemesAsPrivileged([
  { scheme: 'belong', privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true } }
]);

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  let win = null;

  app.on('second-instance', () => {
    if (win) { if (win.isMinimized()) win.restore(); win.focus(); }
  });

  const createWindow = () => {
    win = new BrowserWindow({
      width: 1200,
      height: 820,
      minWidth: 360,
      minHeight: 480,
      title: 'Belong',
      icon: path.join(__dirname, 'build', 'icon.png'),
      backgroundColor: '#ffffff',
      autoHideMenuBar: true,
      webPreferences: { contextIsolation: true, sandbox: true }
    });
    // Links to other sites open in the normal browser.
    win.webContents.setWindowOpenHandler(({ url }) => {
      if (/^https?:/.test(url)) shell.openExternal(url);
      return { action: 'deny' };
    });
    win.webContents.on('will-navigate', (e, url) => {
      if (!url.startsWith('belong://')) { e.preventDefault(); if (/^https?:/.test(url)) shell.openExternal(url); }
    });
    win.loadURL(START);
    win.on('closed', () => { win = null; });
  };

  app.whenReady().then(() => {
    protocol.handle('belong', req => {
      const rel = decodeURIComponent(new URL(req.url).pathname).replace(/^\/+/, '') || 'index.html';
      const file = path.normalize(path.join(WEB, rel));
      if (!file.startsWith(WEB + path.sep)) return new Response('Not found', { status: 404 });
      return net.fetch(pathToFileURL(file).toString());
    });
    Menu.setApplicationMenu(Menu.buildFromTemplate([
      { label: 'File', submenu: [{ role: 'quit' }] },
      { label: 'Edit', submenu: [{ role: 'undo' }, { role: 'redo' }, { type: 'separator' }, { role: 'cut' }, { role: 'copy' }, { role: 'paste' }, { role: 'selectAll' }] },
      { label: 'View', submenu: [{ role: 'reload' }, { role: 'resetZoom' }, { role: 'zoomIn' }, { role: 'zoomOut' }, { type: 'separator' }, { role: 'togglefullscreen' }] }
    ]));
    createWindow();
  });

  app.on('window-all-closed', () => app.quit());
}
