// Desktop shell: opens one window that loads the local UI. No network is used.
const { app, BrowserWindow } = require('electron');
app.whenReady().then(() => {
  const win = new BrowserWindow({ width: 1366, height: 820, minWidth: 1100, minHeight: 700, autoHideMenuBar: true });
  win.loadFile('app/index.html');
});
app.on('window-all-closed', () => app.quit());
