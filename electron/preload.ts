import { contextBridge, ipcRenderer } from 'electron';

// Expose safe desktop bridge API to the renderer process
contextBridge.exposeInMainWorld('desktopBridge', {
  platform: process.platform,

  // --- Filesystem & Terminal ---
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

  // --- Secure Key Vault (Electron safeStorage / OS Keychain) ---
  // RAW KEYS ARE NEVER EXPOSED TO THE RENDERER PROCESS
  saveApiKey: (provider: string, key: string) => ipcRenderer.invoke('vault:saveKey', provider, key),
  deleteApiKey: (provider: string) => ipcRenderer.invoke('vault:deleteKey', provider),
  hasApiKey: (provider: string) => ipcRenderer.invoke('vault:hasKey', provider),
  getConfiguredProviders: () => ipcRenderer.invoke('vault:getConfiguredProviders'),

  // --- LLM Provider Streaming (Main Process HTTPS Execution) ---
  streamLLM: (options: any) => ipcRenderer.invoke('llm:stream', options),
  abortLLM: (executionId: string) => ipcRenderer.invoke('llm:abort', executionId),
  testApiKey: (provider: string) => ipcRenderer.invoke('llm:testKey', provider),
  fetchOpenRouterModels: () => ipcRenderer.invoke('llm:fetchOpenRouterModels'),
  onLLMChunk: (executionId: string, callback: (chunk: string) => void) => {
    const handler = (_: any, chunk: string) => callback(chunk);
    ipcRenderer.on(`llm:chunk:${executionId}`, handler);
    return () => ipcRenderer.removeListener(`llm:chunk:${executionId}`, handler);
  },
  onLLMEnd: (executionId: string, callback: (fullText: string) => void) => {
    const handler = (_: any, fullText: string) => callback(fullText);
    ipcRenderer.on(`llm:end:${executionId}`, handler);
    return () => ipcRenderer.removeListener(`llm:end:${executionId}`, handler);
  },
  onLLMError: (executionId: string, callback: (errorMsg: string) => void) => {
    const handler = (_: any, errorMsg: string) => callback(errorMsg);
    ipcRenderer.on(`llm:error:${executionId}`, handler);
    return () => ipcRenderer.removeListener(`llm:error:${executionId}`, handler);
  },

  // --- Window Controls ---
  toggleFullscreen: () => ipcRenderer.invoke('window:toggleFullscreen'),
  isFullscreen: () => ipcRenderer.invoke('window:isFullscreen'),
  onFullscreenChanged: (callback: (isFs: boolean) => void) => {
    const handler = (_: any, isFs: boolean) => callback(isFs);
    ipcRenderer.on('window:fullscreenChanged', handler);
    return () => ipcRenderer.removeListener('window:fullscreenChanged', handler);
  },
});
