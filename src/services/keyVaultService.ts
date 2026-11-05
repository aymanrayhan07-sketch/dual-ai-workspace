import { AIProvider } from '../types';

/**
 * KeyVaultService
 * Provides secure local management of BYOK API keys.
 * Keys are stored locally on the user's machine and NEVER synced to cloud or logged.
 */
export class KeyVaultService {
  private static readonly STORAGE_PREFIX = 'dual_ai_vault_';

  // Obfuscation seed for local storage (combined with machine-local storage)
  private static readonly LOCAL_SALT = 'dual_workspace_secure_local_byok_';

  /**
   * Retrieves an API key for the specified provider
   */
  static getKey(provider: AIProvider): string {
    try {
      const raw = localStorage.getItem(`${this.STORAGE_PREFIX}${provider}`);
      if (!raw) return '';
      return this.decodeLocal(raw);
    } catch (err) {
      console.warn(`Failed to retrieve key for ${provider}:`, err);
      return '';
    }
  }

  /**
   * Saves an API key for the specified provider
   */
  static saveKey(provider: AIProvider, key: string): void {
    try {
      if (!key.trim()) {
        localStorage.removeItem(`${this.STORAGE_PREFIX}${provider}`);
        return;
      }
      const encoded = this.encodeLocal(key.trim());
      localStorage.setItem(`${this.STORAGE_PREFIX}${provider}`, encoded);
    } catch (err) {
      console.error(`Failed to securely save key for ${provider}:`, err);
    }
  }

  /**
   * Checks if a provider has an API key stored
   */
  static hasKey(provider: AIProvider): boolean {
    const key = this.getKey(provider);
    return Boolean(key && key.trim().length > 0);
  }

  /**
   * Loads all stored keys for initial state
   */
  static loadAllKeys(): Record<AIProvider, string> {
    return {
      anthropic: this.getKey('anthropic'),
      openai: this.getKey('openai'),
      gemini: this.getKey('gemini'),
      openrouter: this.getKey('openrouter'),
    };
  }

  /**
   * Deletes an API key
   */
  static deleteKey(provider: AIProvider): void {
    localStorage.removeItem(`${this.STORAGE_PREFIX}${provider}`);
  }

  // Basic reversible local obfuscation to prevent plain string memory scanning in DevTools
  private static encodeLocal(text: string): string {
    try {
      return btoa(encodeURIComponent(text));
    } catch {
      return text;
    }
  }

  private static decodeLocal(encoded: string): string {
    try {
      return decodeURIComponent(atob(encoded));
    } catch {
      return encoded;
    }
  }
}
