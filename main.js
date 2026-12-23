const { app, BrowserWindow, session, ipcMain, clipboard } = require('electron');
const path = require('path');
const DiscordRPC = require('discord-rpc');
const { autoUpdater } = require('electron-updater');

// Keep background timers and renderers running at full speed in inactive tabs
app.commandLine.appendSwitch('disable-background-timer-throttling');
app.commandLine.appendSwitch('disable-renderer-backgrounding');

// Optional: Replace with your Discord Application Client ID for Rich Presence
const CLIENT_ID = 'YOUR_DISCORD_APP_CLIENT_ID';

let mainWindow;

function sendUpdateStatus(message) {
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send('update-status', message);
  }
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1480,
    height: 860,
    title: 'Tankpit & uTanks Client',
    autoHideMenuBar: true,
    backgroundColor: '#1e1f22',
    webPreferences: {
      nodeIntegration: true,
      contextIsolation: false,
      webviewTag: true,
      backgroundThrottling: false
    }
  });

  session.defaultSession.webRequest.onHeadersReceived((details, callback) => {
    const responseHeaders = { ...details.responseHeaders };
    delete responseHeaders['x-frame-options'];
    delete responseHeaders['X-Frame-Options'];
    callback({ responseHeaders });
  });

  mainWindow.loadFile('index.html');
}

// IPC: Toggle Always on Top
ipcMain.on('toggle-pin', (event, shouldPin) => {
  if (mainWindow) mainWindow.setAlwaysOnTop(shouldPin);
});

// IPC: Screenshot Active Game Area to Clipboard
ipcMain.handle('take-screenshot', async (event, rect) => {
  if (!mainWindow) return false;
  const image = await mainWindow.webContents.capturePage(rect);
  clipboard.writeImage(image);
  return true;
});

// IPC: Capture region as Data URL (for optional OCR chat reading)
ipcMain.handle('capture-region-dataurl', async (event, rect) => {
  if (!mainWindow) return '';
  const image = await mainWindow.webContents.capturePage(rect);
  return image.toDataURL();
});

// IPC: Trigger an immediate restart-and-install when an update is ready
ipcMain.on('install-update-now', () => {
  if (app.isPackaged) {
    autoUpdater.quitAndInstall();
  }
});

// Auto-update via GitHub Releases (packaged builds only)
autoUpdater.autoDownload = true;
autoUpdater.autoInstallOnAppQuit = true;

function setupAutoUpdates() {
  if (!app.isPackaged) return;

  autoUpdater.on('checking-for-update', () => {
    sendUpdateStatus('Checking for client updates...');
  });

  autoUpdater.on('update-available', (info) => {
    sendUpdateStatus(`Update v${info.version} found — downloading...`);
  });

  autoUpdater.on('update-downloaded', (info) => {
    sendUpdateStatus(`v${info.version} ready — restart to apply.`);
  });

  autoUpdater.on('error', (err) => {
    console.error('Auto-update error:', err.message);
  });

  autoUpdater.checkForUpdatesAndNotify().catch((err) => {
    console.error('Update check failed:', err.message);
  });
}

// Optional Discord Rich Presence
function initDiscordRPC() {
  if (!CLIENT_ID || CLIENT_ID === 'YOUR_DISCORD_APP_CLIENT_ID') return;
  const rpc = new DiscordRPC.Client({ transport: 'ipc' });
  rpc.on('ready', () => {
    rpc.setActivity({
      details: 'Playing Tankpit / uTanks',
      state: 'In combat',
      startTimestamp: Date.now(),
      instance: false
    });
  });
  rpc.login({ clientId: CLIENT_ID }).catch((err) => {
    console.error('Discord RPC error:', err);
  });
}

app.whenReady().then(() => {
  createWindow();
  initDiscordRPC();
  setupAutoUpdates();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
