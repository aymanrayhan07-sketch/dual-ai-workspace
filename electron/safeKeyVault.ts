import { app, safeStorage } from 'electron';
import * as path from 'path';
import * as fs from 'fs';

export type AIProviderId = 'anthropic' | 'openai' | 'gemini' | 'openrouter';

interface VaultData {
  version: number;
  keys: Partial<Record<AIProviderId, string>>; // base64-encoded encrypted buffers
}

/**
 * SafeKeyVault
 * Manages BYOK API keys securely using Electron safeStorage (OS Keychain / DPAPI).
 * Plaintext keys are NEVER written to disk, NEVER sent to the renderer process,
 * and NEVER serialized in shared-context payloads or logs.
 */
export class SafeKeyVault {
  private static vaultPath: string | null = null;
  private static memoryCache: Partial<Record<AIProviderId, string>> = {};

  /**
   * Initializes the vault path after app is ready.
   */
  static init(): void {
    if (!this.vaultPath) {
      const userData = app.getPath('userData');
      this.vaultPath = path.join(userData, 'secure_keys.vault');
      this.loadVault();
    }
  }

  /**
   * Checks whether the OS safeStorage encryption system is available.
   */
  static isEncryptionAvailable(): boolean {
    try {
      return safeStorage.isEncryptionAvailable();
    } catch {
      return false;
    }
  }

  /**
   * Saves an API key securely encrypted with OS Keychain / DPAPI.
   * Clears memory cache and writes encrypted buffer to file.
   */
  static saveKey(provider: AIProviderId, key: string): { success: boolean; error?: string } {
    try {
      this.init();
      const trimmed = key.trim();

      if (!trimmed) {
        return this.deleteKey(provider);
      }

      if (!this.isEncryptionAvailable()) {
        return {
          success: false,
          error: 'OS safeStorage encryption is not available on this platform.',
        };
      }

      const encryptedBuffer = safeStorage.encryptString(trimmed);
      const b64 = encryptedBuffer.toString('base64');

      const vault = this.readVaultFile();
      vault.keys[provider] = b64;
      this.writeVaultFile(vault);

      // Cache decrypted key in main process memory only
      this.memoryCache[provider] = trimmed;

      return { success: true };
    } catch (err: any) {
      return { success: false, error: `Failed to encrypt and store key: ${err.message}` };
    }
  }

  /**
   * Retrieves decrypted key for internal Main-Process use only.
   * THIS MUST NEVER BE EXPOSED OVER IPC TO THE RENDERER PROCESS.
   */
  static getKey(provider: AIProviderId): string | null {
    try {
      this.init();

      // Check main-process memory cache first
      if (this.memoryCache[provider]) {
        return this.memoryCache[provider]!;
      }

      const vault = this.readVaultFile();
      const b64 = vault.keys[provider];
      if (!b64) return null;

      if (!this.isEncryptionAvailable()) {
        console.error('[SafeKeyVault] OS safeStorage is not available to decrypt key.');
        return null;
      }

      const encryptedBuffer = Buffer.from(b64, 'base64');
      const decrypted = safeStorage.decryptString(encryptedBuffer);
      this.memoryCache[provider] = decrypted;
      return decrypted;
    } catch (err: any) {
      console.error(`[SafeKeyVault] Error decrypting key for ${provider}:`, err.message);
      return null;
    }
  }

  /**
   * Checks whether a provider key is configured (safe for renderer IPC).
   */
  static hasKey(provider: AIProviderId): boolean {
    this.init();
    if (this.memoryCache[provider]) return true;
    const vault = this.readVaultFile();
    return Boolean(vault.keys[provider]);
  }

  /**
   * Deletes a key from the vault.
   */
  static deleteKey(provider: AIProviderId): { success: boolean; error?: string } {
    try {
      this.init();
      delete this.memoryCache[provider];
      const vault = this.readVaultFile();
      if (vault.keys[provider]) {
        delete vault.keys[provider];
        this.writeVaultFile(vault);
      }
      return { success: true };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  }

  /**
   * Returns a dictionary of configured providers (booleans only - no keys exposed).
   */
  static getConfiguredProviders(): Record<AIProviderId, boolean> {
    this.init();
    const vault = this.readVaultFile();
    return {
      anthropic: Boolean(this.memoryCache.anthropic || vault.keys.anthropic),
      openai: Boolean(this.memoryCache.openai || vault.keys.openai),
      gemini: Boolean(this.memoryCache.gemini || vault.keys.gemini),
      openrouter: Boolean(this.memoryCache.openrouter || vault.keys.openrouter),
    };
  }

  private static readVaultFile(): VaultData {
    if (!this.vaultPath || !fs.existsSync(this.vaultPath)) {
      return { version: 1, keys: {} };
    }

    try {
      const raw = fs.readFileSync(this.vaultPath, 'utf-8');
      const parsed = JSON.parse(raw);
      return {
        version: parsed.version || 1,
        keys: parsed.keys || {},
      };
    } catch (err) {
      console.warn('[SafeKeyVault] Could not parse vault file, initializing new vault:', err);
      return { version: 1, keys: {} };
    }
  }

  private static writeVaultFile(vault: VaultData): void {
    if (!this.vaultPath) return;
    const dir = path.dirname(this.vaultPath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(this.vaultPath, JSON.stringify(vault, null, 2), 'utf-8');
  }

  private static loadVault(): void {
    const vault = this.readVaultFile();
    // Warm memory cache if safeStorage available
    if (this.isEncryptionAvailable()) {
      for (const [provider, b64] of Object.entries(vault.keys)) {
        if (b64) {
          try {
            const buf = Buffer.from(b64, 'base64');
            this.memoryCache[provider as AIProviderId] = safeStorage.decryptString(buf);
          } catch {
            // Ignore decryption error on preload
          }
        }
      }
    }
  }
}
