// Main process: creates the single application window. All app logic lives in src/renderer.
const { app, BrowserWindow, Menu, session, shell } = require('electron');
const path = require('path');
const fs = require('fs');

// The Windows installer saves the chosen language in resources/language.txt.
// The portable version has no installer, so it follows the Windows language.
function startLanguage() {
  try {
    const file = path.join(process.resourcesPath, 'language.txt');
    const language = fs.readFileSync(file, 'utf8').trim() === '1036' ? 'fr' : 'en'; // 1036 = French
    return { lang: language, installed: String(fs.statSync(file).mtimeMs) };
  } catch {
    return { lang: app.getLocale().startsWith('fr') ? 'fr' : 'en' };
  }
}

let mainWindow = null;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 1024,
    minHeight: 640,
    show: false,
    backgroundColor: '#eef0f4',
    icon: path.join(__dirname, '..', 'renderer', 'icon.png'),
    title: 'BVMAC Terminal',
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      backgroundThrottling: false, // keep the simulation running when minimised
    },
  });
  mainWindow.once('ready-to-show', () => {
    mainWindow.maximize();
    mainWindow.show();
  });
  mainWindow.loadFile(path.join(__dirname, '..', 'renderer', 'index.html'), { query: startLanguage() });
  mainWindow.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  mainWindow.webContents.on('will-navigate', (event) => event.preventDefault());
  mainWindow.on('closed', () => { mainWindow = null; });
}

// Only one copy of the terminal can run at a time.
if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (!mainWindow) return;
    if (mainWindow.isMinimized()) mainWindow.restore();
    mainWindow.focus();
  });
  app.whenReady().then(() => {
    Menu.setApplicationMenu(null);
    // The software is offline by design: block every web request.
    session.defaultSession.webRequest.onBeforeRequest(
      { urls: ['http://*/*', 'https://*/*', 'ws://*/*', 'wss://*/*'] },
      (details, callback) => callback({ cancel: true }),
    );
    createWindow();
  });
  app.on('window-all-closed', () => app.quit());
}
