const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  doubleClap:   (openVideo, openClaude, autoAccept) => ipcRenderer.send('double-clap', { openVideo, openClaude, autoAccept }),
  closeApp:     () => ipcRenderer.send('close-app'),
  getBanner:    () => ipcRenderer.invoke('get-banner'),
  getConfig:    () => ipcRenderer.invoke('get-config'),
  setWorkspace: (ws) => ipcRenderer.send('set-workspace', ws),
});
