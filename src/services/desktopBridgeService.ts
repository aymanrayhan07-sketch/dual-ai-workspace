/**
 * DesktopBridgeService
 * Normalizes communication between the React app and native desktop capabilities.
 * Uses window.desktopBridge when running inside Electron.
 * Enforces strict security boundary: all provider calls and key storage occur in main process.
 */

import { AIProvider } from '../types';
import { WebRuntimeService } from './webRuntimeService';

export interface FileEntry {
  name: string;
  path: string;
  isDirectory: boolean;
  children?: FileEntry[];
}

export interface TerminalResult {
  success: boolean;
  exitCode: number;
  stdout: string;
  stderr: string;
}

export interface StreamLLMOptions {
  executionId: string;
  provider: AIProvider;
  model: string;
  systemPrompt?: string;
  messages: Array<{ role: 'user' | 'assistant' | 'system'; content: string }>;
}

export class DesktopBridgeService {
  static isElectron(): boolean {
    return typeof window !== 'undefined' && Boolean((window as any).desktopBridge);
  }

  static async openDirectory(): Promise<string | null> {
    if (this.isElectron()) {
      return (window as any).desktopBridge.openDirectory();
    }
    return WebRuntimeService.openDirectory();
  }

  static async exists(targetPath: string): Promise<boolean> {
    if (this.isElectron()) {
      return (window as any).desktopBridge.exists(targetPath);
    }
    return WebRuntimeService.exists(targetPath);
  }

  static async readFile(filePath: string): Promise<{ success: boolean; content?: string; error?: string }> {
    if (this.isElectron()) {
      return (window as any).desktopBridge.readFile(filePath);
    }
    return WebRuntimeService.readFile(filePath);
  }

  static async writeFile(filePath: string, content: string): Promise<{ success: boolean; error?: string }> {
    if (this.isElectron()) {
      return (window as any).desktopBridge.writeFile(filePath, content);
    }
    return WebRuntimeService.writeFile(filePath, content);
  }

  static async replaceInFile(filePath: string, search: string, replace: string): Promise<{ success: boolean; error?: string }> {
    if (this.isElectron()) {
      return (window as any).desktopBridge.replaceInFile(filePath, search, replace);
    }
    return WebRuntimeService.replaceInFile(filePath, search, replace);
  }

  static async deleteFile(filePath: string): Promise<{ success: boolean; error?: string }> {
    if (this.isElectron()) {
      return (window as any).desktopBridge.deleteFile(filePath);
    }
    return WebRuntimeService.deleteFile(filePath);
  }

  static async listDirectory(dirPath: string, maxDepth: number = 2): Promise<{ success: boolean; tree?: FileEntry[]; error?: string }> {
    if (this.isElectron()) {
      return (window as any).desktopBridge.listDirectory(dirPath, maxDepth);
    }
    return WebRuntimeService.listDirectory(maxDepth);
  }

  static async executeTerminal(
    command: string,
    cwd: string,
    onStdout?: (text: string) => void,
    onStderr?: (text: string) => void
  ): Promise<TerminalResult> {
    const executionId = `exec-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`;

    if (this.isElectron()) {
      const bridge = (window as any).desktopBridge;
      const cleanStdout = onStdout ? bridge.onTerminalStdout(executionId, onStdout) : null;
      const cleanStderr = onStderr ? bridge.onTerminalStderr(executionId, onStderr) : null;

      try {
        const result: TerminalResult = await bridge.executeTerminal(executionId, command, cwd);
        cleanStdout?.();
        cleanStderr?.();
        return result;
      } catch (err: any) {
        cleanStdout?.();
        cleanStderr?.();
        return {
          success: false,
          exitCode: 1,
          stdout: '',
          stderr: err.message,
        };
      }
    }

    const res = await WebRuntimeService.executeBrowserCommand(command);
    if (res.stdout) onStdout?.(res.stdout);
    if (res.stderr) onStderr?.(res.stderr);
    return res;
  }

  // ========================================================
  // SECURE KEY VAULT (ELECTRON safeStorage / WEB SESSION VAULT)
  // KEYS NEVER PERSIST IN LOCALSTORAGE
  // ========================================================

  static async saveApiKey(provider: AIProvider, key: string): Promise<{ success: boolean; error?: string }> {
    if (this.isElectron()) {
      return (window as any).desktopBridge.saveApiKey(provider, key);
    }
    return WebRuntimeService.saveApiKey(provider, key);
  }

  static async deleteApiKey(provider: AIProvider): Promise<{ success: boolean; error?: string }> {
    if (this.isElectron()) {
      return (window as any).desktopBridge.deleteApiKey(provider);
    }
    return WebRuntimeService.deleteApiKey(provider);
  }

  static async hasApiKey(provider: AIProvider): Promise<boolean> {
    if (this.isElectron()) {
      return (window as any).desktopBridge.hasApiKey(provider);
    }
    return WebRuntimeService.hasApiKey(provider);
  }

  static async getConfiguredProviders(): Promise<Record<AIProvider, boolean>> {
    if (this.isElectron()) {
      return (window as any).desktopBridge.getConfiguredProviders();
    }
    return WebRuntimeService.getConfiguredProviders();
  }

  // ========================================================
  // LLM PROVIDER STREAMING (MAIN PROCESS IPC OR WEB HTTPS)
  // ========================================================

  static streamLLM(
    options: StreamLLMOptions,
    onChunk: (chunk: string) => void,
    onEnd: (fullText: string) => void,
    onError: (errorMessage: string) => void
  ): () => void {
    if (!this.isElectron()) {
      return WebRuntimeService.streamLLM(options, onChunk, onEnd, onError);
    }

    const bridge = (window as any).desktopBridge;
    const { executionId } = options;

    const cleanupChunk = bridge.onLLMChunk(executionId, onChunk);
    const cleanupEnd = bridge.onLLMEnd(executionId, (fullText: string) => {
      cleanupChunk?.();
      cleanupEnd?.();
      cleanupError?.();
      onEnd(fullText);
    });
    const cleanupError = bridge.onLLMError(executionId, (errorMsg: string) => {
      cleanupChunk?.();
      cleanupEnd?.();
      cleanupError?.();
      onError(errorMsg);
    });

    bridge.streamLLM(options);

    return () => {
      cleanupChunk?.();
      cleanupEnd?.();
      cleanupError?.();
      bridge.abortLLM(executionId);
    };
  }

  static async abortLLM(executionId: string): Promise<boolean> {
    if (this.isElectron()) {
      return (window as any).desktopBridge.abortLLM(executionId);
    }
    return WebRuntimeService.abortLLM(executionId);
  }

  static async testApiKey(provider: AIProvider): Promise<{ success: boolean; message: string }> {
    if (this.isElectron()) {
      return (window as any).desktopBridge.testApiKey(provider);
    }
    return WebRuntimeService.testApiKey(provider);
  }

  static async fetchOpenRouterModels(): Promise<any[]> {
    if (this.isElectron()) {
      return (window as any).desktopBridge.fetchOpenRouterModels();
    }
    return [];
  }

  static async toggleWindowFullscreen(): Promise<boolean> {
    if (this.isElectron() && (window as any).desktopBridge.toggleFullscreen) {
      return (window as any).desktopBridge.toggleFullscreen();
    }
    if (typeof document !== 'undefined') {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen?.();
        return true;
      } else {
        await document.exitFullscreen?.();
        return false;
      }
    }
    return false;
  }

  static async isWindowFullscreen(): Promise<boolean> {
    if (this.isElectron() && (window as any).desktopBridge.isFullscreen) {
      return (window as any).desktopBridge.isFullscreen();
    }
    return typeof document !== 'undefined' && Boolean(document.fullscreenElement);
  }

  static onWindowFullscreenChanged(callback: (isFs: boolean) => void): () => void {
    if (this.isElectron() && (window as any).desktopBridge.onFullscreenChanged) {
      return (window as any).desktopBridge.onFullscreenChanged(callback);
    }
    if (typeof document !== 'undefined') {
      const handler = () => callback(Boolean(document.fullscreenElement));
      document.addEventListener('fullscreenchange', handler);
      return () => document.removeEventListener('fullscreenchange', handler);
    }
    return () => {};
  }

  /**
   * Identifies if an action is potentially destructive and requires user confirmation
   */
  static isDestructiveOperation(toolName: string, parameters: Record<string, any>): {
    isDestructive: boolean;
    reason?: string;
  } {
    if (toolName === 'delete_file') {
      return {
        isDestructive: true,
        reason: `Permit permanent deletion of file: "${parameters.path}"`,
      };
    }

    if (toolName === 'execute_command') {
      const cmd = (parameters.command || '').toLowerCase().trim();
      const dangerousPatterns = [
        'rm -rf', 'rm -r', 'del /f', 'del /s', 'format ', 'drop database', 'git reset --hard',
        'git clean -fd', 'npm publish', 'curl -o', 'wget ', 'chmod 777', 'shutdown'
      ];

      for (const pattern of dangerousPatterns) {
        if (cmd.includes(pattern)) {
          return {
            isDestructive: true,
            reason: `Permit execution of potentially sensitive or destructive command: "${parameters.command}"`,
          };
        }
      }
    }

    return { isDestructive: false };
  }
}
