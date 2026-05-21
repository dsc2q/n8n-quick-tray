const { contextBridge, ipcRenderer } = require('electron');

// Expose safe, selected APIs to the renderer process
contextBridge.exposeInMainWorld('electronAPI', {
  // Window controls
  hideWindow: () => ipcRenderer.send('window-hide'),
  resizeWindow: (height) => ipcRenderer.send('window-resize', height),

  // Configuration persistence
  saveConfig: (config) => ipcRenderer.send('config-save', config),
  getConfig: () => ipcRenderer.invoke('config-get'),

  // Logging bridge
  logToServer: (msg) => ipcRenderer.send('log-message', msg),
});
