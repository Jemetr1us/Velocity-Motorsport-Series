const { app, BrowserWindow, Menu, shell } = require('electron');
const path = require('path');
const URL_ = 'https://jemetr1us.github.io/Velocity-Motorsport-Series/';
if (!app.requestSingleInstanceLock()) app.quit();
function make() {
  const w = new BrowserWindow({ width: 1280, height: 860, minWidth: 420, minHeight: 600, backgroundColor: '#0d1226', title: 'VWS', autoHideMenuBar: true });
  if (process.platform === 'win32') Menu.setApplicationMenu(null);
  w.loadURL(URL_);
  w.webContents.on('did-fail-load', (e, code, d, u, main) => { if (main && code !== -3) w.loadFile(path.join(__dirname, 'offline.html')); });
  w.webContents.setWindowOpenHandler(({ url }) => { shell.openExternal(url); return { action: 'deny' }; });
  w.webContents.on('will-navigate', (e, url) => { if (!url.startsWith(URL_) && !url.startsWith('file:')) { e.preventDefault(); shell.openExternal(url); } });
}
app.whenReady().then(() => { make(); app.on('activate', () => { if (!BrowserWindow.getAllWindows().length) make(); }); });
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
