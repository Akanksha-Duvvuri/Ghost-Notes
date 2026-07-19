const { app, BrowserWindow, globalShortcut, ipcMain, dialog, screen } = require('electron');
const path = require('path');
const fs = require('fs');
const { marked } = require('marked');

let win = null;
let isVisible = true;

// ---- Window creation ---------------------------------------------------

function createWindow() {
  const primary = screen.getPrimaryDisplay();
  const { width, height } = primary.workAreaSize;

  win = new BrowserWindow({
    width: 420,
    height: 320,
    x: Math.round(width - 460),
    y: Math.round(height - 400),
    frame: false,           // no OS title bar/border
    transparent: true,      // lets the translucent CSS background show the desktop through it
    alwaysOnTop: true,
    resizable: true,
    movable: true,
    skipTaskbar: true,      // don't show in taskbar / dock switcher
    hasShadow: false,
    fullscreenable: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false
    }
  });

  win.setAlwaysOnTop(true, 'screen-saver'); // stays above fullscreen apps too
  win.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });

  // THIS is the line that makes the window invisible to screen capture / recording / sharing.
  // macOS  -> maps to NSWindowSharingType.none
  // Windows -> maps to SetWindowDisplayAffinity(WDA_EXCLUDEFROMCAPTURE)
  win.setContentProtection(true);

  // Dev: Vite dev server (hot reload). Prod: static build output from dist/.
  const devUrl = process.env.ELECTRON_START_URL;
  if (devUrl) {
    win.loadURL(devUrl);
    win.webContents.openDevTools({ mode: 'detach' });
  } else {
    win.loadFile(path.join(__dirname, '..', 'dist', 'index.html'));
  }

  win.on('closed', () => { win = null; });
}

// ---- Global shortcuts ----------------------------------------------------

function registerShortcuts() {
  // Toggle show/hide — the main "panic button"
  globalShortcut.register('CommandOrControl+Shift+H', () => {
    toggleVisibility();
  });

  // Manual line-advance (stand-in for voice-follow, see README)
  globalShortcut.register('CommandOrControl+Down', () => {
    if (win) win.webContents.send('advance-line', 1);
  });
  globalShortcut.register('CommandOrControl+Up', () => {
    if (win) win.webContents.send('advance-line', -1);
  });
}

function toggleVisibility() {
  if (!win) return;
  isVisible = !isVisible;
  if (isVisible) {
    win.show();
  } else {
    win.hide();
  }
}

// ---- App lifecycle ---------------------------------------------------

app.whenReady().then(() => {
  createWindow();
  registerShortcuts();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('will-quit', () => {
  globalShortcut.unregisterAll();
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

// ---- IPC: file import (preserves formatting) ---------------------------

ipcMain.handle('import-notes', async () => {
  const result = await dialog.showOpenDialog(win, {
    properties: ['openFile'],
    filters: [
      { name: 'Notes', extensions: ['md', 'txt', 'markdown'] }
    ]
  });

  if (result.canceled || result.filePaths.length === 0) return null;

  const filePath = result.filePaths[0];
  const raw = fs.readFileSync(filePath, 'utf-8');
  const ext = path.extname(filePath).toLowerCase();

  if (ext === '.md' || ext === '.markdown') {
    // Render markdown to HTML so bold/italic/headers/lists/checkboxes survive the import
    const html = marked.parse(raw);
    return { type: 'html', content: html, raw };
  }

  // Plain .txt — import as-is, line breaks preserved
  return { type: 'text', content: raw, raw };
});

// ---- IPC: misc window controls -----------------------------------------

ipcMain.on('close-app', () => {
  app.quit();
});

ipcMain.on('hide-window', () => {
  if (win) win.hide();
});
