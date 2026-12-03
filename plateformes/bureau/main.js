/* ISNAD 2.x — la version pour ordinateur (Steam) : une fenêtre Electron qui ouvre le paquet web (www/index.html, posé par
   v2/tools/plateformes/steam.js), sans rien y changer. Aucun accès au système depuis la page (contextIsolation, sandbox,
   pas de Node) ; aucune navigation hors du fichier ; un lien https s'ouvre dans le navigateur du joueur.
   La partie est gardée par la page elle-même (localStorage), dans le dossier de l'application. F11 : plein écran. */
const { app, BrowserWindow, Menu, shell } = require('electron');
const path = require('path');

app.setName('ISNAD');

function ouvrir() {
  const w = new BrowserWindow({
    width: 1280, height: 720, minWidth: 640, minHeight: 360, backgroundColor: '#07060d', title: 'ISNAD', autoHideMenuBar: true,
    webPreferences: { contextIsolation: true, sandbox: true, nodeIntegration: false, spellcheck: false }
  });
  w.webContents.setWindowOpenHandler(({ url }) => { if (/^https:\/\//.test(url)) shell.openExternal(url); return { action: 'deny' }; });
  w.webContents.on('will-navigate', (e, url) => { if (!url.startsWith('file:')) { e.preventDefault(); if (/^https:\/\//.test(url)) shell.openExternal(url); } });
  w.webContents.on('before-input-event', (e, i) => { if (i.type === 'keyDown' && i.key === 'F11') { w.setFullScreen(!w.isFullScreen()); e.preventDefault(); } });
  w.loadFile(path.join(__dirname, 'www', 'index.html'));
}

// sur macOS, le menu de l'application (Quitter, ⌘Q) et celui d'édition (copier-coller dans le nom du personnage) ;
// ailleurs, aucun menu
Menu.setApplicationMenu(process.platform === 'darwin' ? Menu.buildFromTemplate([{ role: 'appMenu' }, { role: 'editMenu' }]) : null);
app.whenReady().then(ouvrir);
app.on('window-all-closed', () => app.quit());
