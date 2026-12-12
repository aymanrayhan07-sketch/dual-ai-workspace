import { app, BrowserWindow, ipcMain, dialog, shell, Menu } from 'electron';
import * as path from 'path';
import * as fs from 'fs';
import { spawn } from 'child_process';
import { SafeKeyVault, AIProviderId } from './safeKeyVault';
import { LLMProviderService, StreamOptions } from './llmProviderService';

let mainWindow: BrowserWindow | null = null;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 1024,
    minHeight: 680,
    title: 'Dual AI Workspace',
    backgroundColor: '#0b0e14',
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: true,
    },
  });

  mainWindow.setMenuBarVisibility(false);

  const isDev = !app.isPackaged && process.env.NODE_ENV !== 'production';
  const devUrl = process.env.VITE_DEV_SERVER_URL || 'http://localhost:5173';

  if (isDev) {
    mainWindow.loadURL(devUrl);
    if (process.env.OPEN_DEVTOOLS === 'true') {
      mainWindow.webContents.openDevTools({ mode: 'detach' });
    }
  } else {
    mainWindow.loadFile(path.join(__dirname, '../dist/index.html'));
  }

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('http:') || url.startsWith('https:')) {
      shell.openExternal(url);
    }
    return { action: 'deny' };
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });

  mainWindow.on('enter-full-screen', () => {
    mainWindow?.webContents.send('window:fullscreenChanged', true);
  });

  mainWindow.on('leave-full-screen', () => {
    mainWindow?.webContents.send('window:fullscreenChanged', false);
  });
}

app.whenReady().then(() => {
  SafeKeyVault.init();
  Menu.setApplicationMenu(null);
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

// ==========================================
// DESKTOP IPC SERVICES (REAL PROJECT ACCESS)
// ==========================================

// 1. Folder Selection Dialog
ipcMain.handle('dialog:openDirectory', async () => {
  if (!mainWindow) return null;
  const result = await dialog.showOpenDialog(mainWindow, {
    properties: ['openDirectory', 'createDirectory'],
  });
  if (result.canceled || result.filePaths.length === 0) return null;
  return result.filePaths[0];
});

// 2. File Exists Check
ipcMain.handle('fs:exists', async (_, targetPath: string) => {
  try {
    await fs.promises.access(targetPath);
    return true;
  } catch {
    return false;
  }
});

// 3. Read File
ipcMain.handle('fs:readFile', async (_, filePath: string) => {
  try {
    const content = await fs.promises.readFile(filePath, 'utf-8');
    return { success: true, content };
  } catch (err: any) {
    return { success: false, error: err.message };
  }
});

// 4. Write File (with auto mkdir)
ipcMain.handle('fs:writeFile', async (_, filePath: string, content: string) => {
  try {
    const parentDir = path.dirname(filePath);
    await fs.promises.mkdir(parentDir, { recursive: true });
    await fs.promises.writeFile(filePath, content, 'utf-8');
    return { success: true };
  } catch (err: any) {
    return { success: false, error: err.message };
  }
});

// 5. Replace In File (Search & Replace Diff)
ipcMain.handle('fs:replaceInFile', async (_, filePath: string, search: string, replace: string) => {
  try {
    const content = await fs.promises.readFile(filePath, 'utf-8');
    if (!content.includes(search)) {
      return { success: false, error: 'Target string not found in file' };
    }
    const updated = content.replace(search, replace);
    await fs.promises.writeFile(filePath, updated, 'utf-8');
    return { success: true };
  } catch (err: any) {
    return { success: false, error: err.message };
  }
});

// 6. Delete File
ipcMain.handle('fs:deleteFile', async (_, filePath: string) => {
  try {
    await fs.promises.unlink(filePath);
    return { success: true };
  } catch (err: any) {
    return { success: false, error: err.message };
  }
});

// 7. List Directory (Recursive with depth limit, ignores node_modules & .git)
ipcMain.handle('fs:listDirectory', async (_, dirPath: string, maxDepth: number = 2) => {
  try {
    async function scan(currentDir: string, currentDepth: number): Promise<any[]> {
      if (currentDepth > maxDepth) return [];
      const entries = await fs.promises.readdir(currentDir, { withFileTypes: true });
      const results: any[] = [];

      for (const entry of entries) {
        if (entry.name === 'node_modules' || entry.name === '.git' || entry.name === 'dist' || entry.name === 'release') {
          continue;
        }

        const fullPath = path.join(currentDir, entry.name);
        const relPath = path.relative(dirPath, fullPath);

        if (entry.isDirectory()) {
          const children = await scan(fullPath, currentDepth + 1);
          results.push({
            name: entry.name,
            path: relPath,
            isDirectory: true,
            children,
          });
        } else {
          results.push({
            name: entry.name,
            path: relPath,
            isDirectory: false,
          });
        }
      }
      return results;
    }

    const tree = await scan(dirPath, 1);
    return { success: true, tree };
  } catch (err: any) {
    return { success: false, error: err.message };
  }
});

// 8. Execute Terminal Command with Output Streaming
const activeProcesses = new Map<string, any>();

ipcMain.handle('terminal:execute', async (event, executionId: string, command: string, cwd: string) => {
  return new Promise((resolve) => {
    try {
      const isWin = process.platform === 'win32';
      const shellCmd = isWin ? 'powershell.exe' : '/bin/sh';
      const shellArgs = isWin ? ['-NoProfile', '-NonInteractive', '-Command', command] : ['-c', command];

      const child = spawn(shellCmd, shellArgs, {
        cwd,
        windowsHide: true,
        env: { ...process.env, CI: 'true', FORCE_COLOR: '1' },
      });

      activeProcesses.set(executionId, child);

      let stdout = '';
      let stderr = '';

      child.stdout?.on('data', (data) => {
        const text = data.toString();
        stdout += text;
        event.sender.send(`terminal:stdout:${executionId}`, text);
      });

      child.stderr?.on('data', (data) => {
        const text = data.toString();
        stderr += text;
        event.sender.send(`terminal:stderr:${executionId}`, text);
      });

      child.on('close', (code) => {
        activeProcesses.delete(executionId);
        resolve({
          success: code === 0,
          exitCode: code ?? 0,
          stdout,
          stderr,
        });
      });

      child.on('error', (err) => {
        activeProcesses.delete(executionId);
        resolve({
          success: false,
          exitCode: 1,
          stdout,
          stderr: err.message,
        });
      });
    } catch (err: any) {
      resolve({
        success: false,
        exitCode: 1,
        stdout: '',
        stderr: err.message,
      });
    }
  });
});

ipcMain.handle('terminal:kill', async (_, executionId: string) => {
  const child = activeProcesses.get(executionId);
  if (child) {
    try {
      if (process.platform === 'win32') {
        spawn('taskkill', ['/pid', child.pid.toString(), '/f', '/t']);
      } else {
        child.kill('SIGTERM');
      }
      activeProcesses.delete(executionId);
      return { success: true };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  }
  return { success: false, error: 'Process not found' };
});

// ==========================================
// SECURE KEY VAULT IPC (OS KEYCHAIN / DPAPI)
// RAW KEYS ARE NEVER EXPOSED TO THE RENDERER
// ==========================================

ipcMain.handle('vault:saveKey', async (_, provider: AIProviderId, key: string) => {
  return SafeKeyVault.saveKey(provider, key);
});

ipcMain.handle('vault:deleteKey', async (_, provider: AIProviderId) => {
  return SafeKeyVault.deleteKey(provider);
});

ipcMain.handle('vault:hasKey', async (_, provider: AIProviderId) => {
  return SafeKeyVault.hasKey(provider);
});

ipcMain.handle('vault:getConfiguredProviders', async () => {
  return SafeKeyVault.getConfiguredProviders();
});

// ==========================================
// LLM PROVIDER STREAMING IPC (MAIN PROCESS)
// ALL API CALLS HAPPEN IN ELECTRON MAIN
// ==========================================

ipcMain.handle('llm:stream', async (event, options: StreamOptions) => {
  const executionId = options.executionId;
  LLMProviderService.streamCompletion(
    options,
    (chunk) => {
      if (!event.sender.isDestroyed()) {
        event.sender.send(`llm:chunk:${executionId}`, chunk);
      }
    },
    (fullText) => {
      if (!event.sender.isDestroyed()) {
        event.sender.send(`llm:end:${executionId}`, fullText);
      }
    },
    (errorMessage) => {
      if (!event.sender.isDestroyed()) {
        event.sender.send(`llm:error:${executionId}`, errorMessage);
      }
    }
  );
  return { success: true };
});

ipcMain.handle('llm:abort', async (_, executionId: string) => {
  return LLMProviderService.abortStream(executionId);
});

ipcMain.handle('llm:testKey', async (_, provider: AIProviderId) => {
  return LLMProviderService.testApiKey(provider);
});

ipcMain.handle('llm:fetchOpenRouterModels', async () => {
  return LLMProviderService.fetchOpenRouterModels();
});

// ==========================================
// WINDOW FULLSCREEN CONTROL
// ==========================================

ipcMain.handle('window:toggleFullscreen', async () => {
  if (!mainWindow) return false;
  const next = !mainWindow.isFullScreen();
  mainWindow.setFullScreen(next);
  return next;
});

ipcMain.handle('window:isFullscreen', async () => {
  return mainWindow ? mainWindow.isFullScreen() : false;
});
