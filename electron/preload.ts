import { contextBridge, ipcRenderer } from 'electron';

// Expose safe desktop bridge API to the renderer process
contextBridge.exposeInMainWorld('desktopBridge', {
  openDirectory: () => ipcRenderer.invoke('dialog:openDirectory'),
  readDirectory: (dirPath: string) => ipcRenderer.invoke('fs:readDirectory', dirPath),
  platform: process.platform,
});
