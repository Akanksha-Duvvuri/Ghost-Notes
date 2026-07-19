const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('ghostAPI', {
  importNotes: () => ipcRenderer.invoke('import-notes'),
  closeApp: () => ipcRenderer.send('close-app'),
  hideWindow: () => ipcRenderer.send('hide-window'),
  onAdvanceLine: (callback) => ipcRenderer.on('advance-line', (_event, direction) => callback(direction))
});
