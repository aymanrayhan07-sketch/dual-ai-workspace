import { AIProvider } from '../types';
import { DesktopBridgeService } from './desktopBridgeService';

/**
 * KeyVaultService
 * Manages API keys securely.
 * In Electron, delegates 100% to Electron Main Process safeStorage (OS Keychain / DPAPI).
 * Plaintext keys are NEVER stored in localStorage, NEVER logged, and NEVER sent to renderer.
 */
export class KeyVaultService {
  private static readonly LEGACY_PREFIX = 'dual_ai_vault_';

  /**
   * Initializes vault and purges any legacy plaintext / obfuscated keys from localStorage.
   */
  static purgeLegacyLocalStorageKeys(): void {
    try {
      const providers: AIProvider[] = ['anthropic', 'openai', 'gemini', 'openrouter'];
      providers.forEach((p) => {
        localStorage.removeItem(`${this.LEGACY_PREFIX}${p}`);
      });
    } catch {
      // Ignore in non-browser envs
    }
  }

  /**
   * Saves an API key via safeStorage IPC.
   * Cleans input and sends directly to Electron Main.
   */
  static async saveKey(provider: AIProvider, key: string): Promise<{ success: boolean; error?: string }> {
    this.purgeLegacyLocalStorageKeys();
    return DesktopBridgeService.saveApiKey(provider, key);
  }

  /**
   * Deletes an API key from OS Keychain.
   */
  static async deleteKey(provider: AIProvider): Promise<{ success: boolean; error?: string }> {
    this.purgeLegacyLocalStorageKeys();
    return DesktopBridgeService.deleteApiKey(provider);
  }

  /**
   * Checks whether a provider key is configured.
   */
  static async hasKey(provider: AIProvider): Promise<boolean> {
    return DesktopBridgeService.hasApiKey(provider);
  }

  /**
   * Returns a map of which providers have configured keys.
   */
  static async getConfiguredProviders(): Promise<Record<AIProvider, boolean>> {
    this.purgeLegacyLocalStorageKeys();
    return DesktopBridgeService.getConfiguredProviders();
  }
}
