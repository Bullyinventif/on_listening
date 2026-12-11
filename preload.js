const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  closeApp: () => ipcRenderer.send('close-app'),
  minimizeApp: () => ipcRenderer.send('minimize-app'),
  onUpdate: (callback) => ipcRenderer.on('update', callback),
  send: (channel, data) => ipcRenderer.send(channel, data)
});

// Exposer l'API Windows Media Session si disponible
if (process.platform === 'win32') {
  contextBridge.exposeInMainWorld('windowsMedia', {
    getCurrentTrack: async () => {
      // Cela sera implémenté dans le renderer
      return null;
    }
  });
}
