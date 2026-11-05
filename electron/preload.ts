import { contextBridge, ipcRenderer } from 'electron';

// Expose safe desktop bridge API to the renderer process
contextBridge.exposeInMainWorld('desktopBridge', {
  platform: process.platform,
  openDirectory: () => ipcRenderer.invoke('dialog:openDirectory'),
  exists: (targetPath: string) => ipcRenderer.invoke('fs:exists', targetPath),
  readFile: (filePath: string) => ipcRenderer.invoke('fs:readFile', filePath),
  writeFile: (filePath: string, content: string) => ipcRenderer.invoke('fs:writeFile', filePath, content),
  replaceInFile: (filePath: string, search: string, replace: string) => 
    ipcRenderer.invoke('fs:replaceInFile', filePath, search, replace),
  deleteFile: (filePath: string) => ipcRenderer.invoke('fs:deleteFile', filePath),
  listDirectory: (dirPath: string, maxDepth?: number) => ipcRenderer.invoke('fs:listDirectory', dirPath, maxDepth),
  executeTerminal: (executionId: string, command: string, cwd: string) => 
    ipcRenderer.invoke('terminal:execute', executionId, command, cwd),
  killTerminal: (executionId: string) => ipcRenderer.invoke('terminal:kill', executionId),
  onTerminalStdout: (executionId: string, callback: (text: string) => void) => {
    const handler = (_: any, data: string) => callback(data);
    ipcRenderer.on(`terminal:stdout:${executionId}`, handler);
    return () => ipcRenderer.removeListener(`terminal:stdout:${executionId}`, handler);
  },
  onTerminalStderr: (executionId: string, callback: (text: string) => void) => {
    const handler = (_: any, data: string) => callback(data);
    ipcRenderer.on(`terminal:stderr:${executionId}`, handler);
    return () => ipcRenderer.removeListener(`terminal:stderr:${executionId}`, handler);
  },
});
