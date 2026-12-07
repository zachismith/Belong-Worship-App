// Belong desktop app (Windows and Mac): shows the web app (copied into ./web at build time) in its own window.
// Files are served from a private belong:// address so songs saved in the app stay put between launches.
const { app, BrowserWindow, protocol, net, shell, Menu, ipcMain } = require('electron');
const path = require('path');
const http = require('http');
const crypto = require('crypto');
const { pathToFileURL } = require('url');

const WEB = path.join(__dirname, 'web');
const START = 'belong://app/index.html';
// The Belong website, where Google sign-in runs for the desktop app (Google doesn't allow it inside an app window).
const SITE = 'https://zachismith.github.io/Belong-Worship-App/';

protocol.registerSchemesAsPrivileged([
  { scheme: 'belong', privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true } }
]);

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  let win = null;

  app.on('second-instance', () => {
    if (win) { if (win.isMinimized()) win.restore(); win.focus(); } else if (app.isReady()) createWindow();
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
      webPreferences: { contextIsolation: true, sandbox: true, preload: path.join(__dirname, 'preload.js') }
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

  /* Google sign-in, the way Google asks desktop apps to do it: in the person's normal browser.
     The app listens on a one-time address on this computer (127.0.0.1, a random port), opens the Belong website
     there, and the website sends the browser back to that address with the Google tokens once the person has
     signed in. A random state value makes sure the answer belongs to this request. The app then signs in to
     Firebase with those tokens. */
  let signing = null;
  const endSignIn = result => {
    if (!signing) return;
    const s = signing; signing = null;
    clearTimeout(s.timer); s.server.close(); s.resolve(result);
  };
  const page = (title, text) => `<!doctype html><meta charset="utf-8"><title>${title}</title>
<body style="font:16px/1.5 system-ui,sans-serif;background:#f1f4f0;color:#17181c;display:grid;place-items:center;height:100vh;margin:0">
<div style="background:#fff;border:1px solid #dfe5de;border-radius:18px;padding:28px 32px;max-width:420px;text-align:center">
<h1 style="font-size:22px;margin:0 0 8px">${title}</h1><p style="margin:0;color:#5c6460">${text}</p></div>`;
  const fromApp = e => (e.senderFrame?.url || '').startsWith('belong://');

  // Starts the one-time address and resolves with its port and state, plus `result`, which settles with what the
  // browser hands back: Google tokens, or an emailed sign-in link. A new sign-in ends any earlier one.
  const listen = minutes => new Promise((resolve, reject) => {
    endSignIn(null);
    const state = crypto.randomBytes(24).toString('hex');
    let settle; const result = new Promise(r => { settle = r; });
    const server = http.createServer((req, res) => {
      const url = new URL(req.url, 'http://127.0.0.1');
      if (url.pathname !== '/callback') { res.writeHead(404).end(); return; }
      if (!signing || signing.server !== server || url.searchParams.get('state') !== state) {
        res.writeHead(400, { 'Content-Type': 'text/html; charset=utf-8' }).end(page('Sign-in expired', 'Go back to Belong and sign in again.'));
        return;
      }
      const idToken = url.searchParams.get('id_token'), accessToken = url.searchParams.get('access_token');
      // An emailed sign-in link only counts if it comes back to the Belong website, the address it was sent with.
      const link = url.searchParams.get('link');
      const okLink = link && link.startsWith(SITE) ? link : null;
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer' })
        .end(page(okLink ? 'Back to Belong' : 'You are signed in', okLink ? 'Belong is signing you in. You can close this tab.' : 'You can close this tab and go back to Belong.'));
      if (win) { if (win.isMinimized()) win.restore(); win.show(); win.focus(); }
      app.focus({ steal: true });
      endSignIn(okLink ? { link: okLink } : idToken || accessToken ? { idToken, accessToken } : null);
    });
    server.on('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      signing = { server, resolve: settle, timer: setTimeout(() => endSignIn(null), minutes * 60 * 1000) };
      resolve({ port, state, result });
    });
  });

  ipcMain.handle('belong:sign-in', async e => {
    if (!fromApp(e)) return null;
    const s = await listen(10);
    shell.openExternal(`${SITE}?desktop-signin=${s.port}&state=${s.state}`);
    return s.result;
  });

  /* Sign-in by emailed link. The app sends the email itself (see sync.js), with a link back to the Belong website
     carrying this one-time address. When the person clicks it, the website hands the link to the app here, and
     the app signs in with it. Emails can take a while, so this waits longer than Google sign-in. */
  let linkResult = Promise.resolve(null);
  ipcMain.handle('belong:link-start', async e => {
    if (!fromApp(e)) return null;
    const s = await listen(30);
    linkResult = s.result;
    return { url: `${SITE}?desktop-signin=${s.port}&state=${s.state}` };
  });
  ipcMain.handle('belong:link-wait', e => (fromApp(e) ? linkResult : null));
  ipcMain.handle('belong:sign-in-cancel', e => { if (fromApp(e)) endSignIn(null); });

  app.whenReady().then(() => {
    protocol.handle('belong', req => {
      const rel = decodeURIComponent(new URL(req.url).pathname).replace(/^\/+/, '') || 'index.html';
      const file = path.normalize(path.join(WEB, rel));
      if (!file.startsWith(WEB + path.sep)) return new Response('Not found', { status: 404 });
      return net.fetch(pathToFileURL(file).toString());
    });
    const mac = process.platform === 'darwin';
    Menu.setApplicationMenu(Menu.buildFromTemplate([
      // On a Mac the first menu is the app's own (About, Hide, Quit); Windows gets a File menu instead.
      mac ? { role: 'appMenu' } : { label: 'File', submenu: [{ role: 'quit' }] },
      { label: 'Edit', submenu: [{ role: 'undo' }, { role: 'redo' }, { type: 'separator' }, { role: 'cut' }, { role: 'copy' }, { role: 'paste' }, { role: 'selectAll' }] },
      { label: 'View', submenu: [{ role: 'reload' }, { role: 'resetZoom' }, { role: 'zoomIn' }, { role: 'zoomOut' }, { type: 'separator' }, { role: 'togglefullscreen' }] },
      ...(mac ? [{ role: 'windowMenu' }] : [])
    ]));
    createWindow();
  });

  // On a Mac, closing the window leaves Belong running in the Dock, as Mac apps do; clicking the Dock icon opens it again.
  app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
  app.on('activate', () => { if (!win && app.isReady()) createWindow(); });
}
