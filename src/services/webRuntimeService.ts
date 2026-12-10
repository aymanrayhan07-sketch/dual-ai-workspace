import { AIProvider } from '../types';
import { FileEntry, StreamLLMOptions, TerminalResult } from './desktopBridgeService';

/**
 * WebRuntimeService
 * Provides full live product functionality when Dual AI Workspace runs directly
 * in a web browser (Chrome, Edge, Safari, Firefox) outside of Electron:
 * 1. Session-scoped BYOK API key vault (sessionStorage; cleared when browser tab closes).
 * 2. Direct HTTPS SSE streaming to OpenAI, Anthropic, Google Gemini, and OpenRouter.
 * 3. Real local folder access via the Web File System Access API (showDirectoryPicker)
 *    with persistent localStorage virtual workspace fallback.
 */

const SESSION_KEY_PREFIX = 'dual_ai_web_session_key_';
const VIRTUAL_FS_PREFIX = 'virtual_fs_';
const VIRTUAL_FS_INDEX = 'virtual_fs_index_list';

function sanitizeSensitiveOutput(text: string): string {
  if (!text) return text;
  return text
    .replace(/[?&]key=[^&\s]+/gi, '?key=[REDACTED]')
    .replace(/sk-ant-[a-zA-Z0-9_\-]+/g, '[REDACTED_API_KEY]')
    .replace(/sk-proj-[a-zA-Z0-9_\-]+/g, '[REDACTED_API_KEY]')
    .replace(/sk-or-v1-[a-zA-Z0-9_\-]+/g, '[REDACTED_API_KEY]')
    .replace(/sk-[a-zA-Z0-9_\-]{15,}/g, '[REDACTED_API_KEY]')
    .replace(/AIza[0-9A-Za-z\-_]{35}/g, '[REDACTED_API_KEY]')
    .replace(/Bearer\s+[a-zA-Z0-9_\-\.]{15,}/gi, 'Bearer [REDACTED_TOKEN]');
}

function getProviderDisplayName(provider: AIProvider): string {
  switch (provider) {
    case 'anthropic': return 'Anthropic (Claude)';
    case 'openai': return 'OpenAI';
    case 'gemini': return 'Google Gemini';
    case 'openrouter': return 'OpenRouter';
    default: return provider;
  }
}

function mapProviderError(
  provider: AIProvider,
  model: string,
  status: number,
  errorData: any,
  rawStatusText: string
): string {
  const providerName = getProviderDisplayName(provider);
  const rawErrMsg = errorData?.error?.message || errorData?.message || '';
  const errMsg = sanitizeSensitiveOutput(rawErrMsg);
  const statusText = sanitizeSensitiveOutput(rawStatusText || '');

  const isQuota =
    status === 402 ||
    errMsg.toLowerCase().includes('quota') ||
    errMsg.toLowerCase().includes('credits') ||
    errMsg.toLowerCase().includes('insufficient_quota') ||
    errMsg.toLowerCase().includes('billing');

  if (isQuota) {
    return `Insufficient Credits / Billing Issue (402/Quota): Your ${providerName} account has exhausted its quota, has insufficient balance, or requires active payment details. Please check your ${providerName} billing dashboard.`;
  }

  switch (status) {
    case 401:
      return `Authentication Failed (401): The API key configured for ${providerName} is invalid, expired, or revoked. Please update your key in Settings.`;
    case 403:
      return `Access Denied (403): Your ${providerName} API key does not have permission to access model "${model}" or this endpoint.`;
    case 404:
      return `Model Not Found (404): The requested model "${model}" was not found or is deprecated on ${providerName}.`;
    case 429:
      return `Rate Limit Exceeded (429): ${providerName} request rate limit or tokens-per-minute threshold was exceeded. Please wait a few moments before retrying.`;
    case 500:
    case 502:
    case 503:
    case 504:
    case 529:
      return `Service Unavailable (${status}): ${providerName} servers are currently overloaded or undergoing maintenance. Please try again shortly.`;
    default:
      if (errMsg) return `${providerName} API Error (${status}): ${errMsg}`;
      return `${providerName} API Error (${status}): ${statusText || 'Unexpected response'}`;
  }
}

export class WebRuntimeService {
  private static activeControllers = new Map<string, AbortController>();
  private static mountedDirHandle: any = null;
  private static mountedDirName: string | null = null;

  // ========================================================
  // 1. SESSION-SCOPED WEB KEY VAULT
  // ========================================================

  static saveApiKey(provider: AIProvider, key: string): { success: boolean; error?: string } {
    try {
      const trimmed = key.trim();
      if (!trimmed) {
        return this.deleteApiKey(provider);
      }
      sessionStorage.setItem(`${SESSION_KEY_PREFIX}${provider}`, trimmed);
      return { success: true };
    } catch (err: any) {
      return { success: false, error: err.message || 'Unable to store key in browser session' };
    }
  }

  static deleteApiKey(provider: AIProvider): { success: boolean; error?: string } {
    try {
      sessionStorage.removeItem(`${SESSION_KEY_PREFIX}${provider}`);
      return { success: true };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  }

  static getApiKey(provider: AIProvider): string | null {
    try {
      return sessionStorage.getItem(`${SESSION_KEY_PREFIX}${provider}`);
    } catch {
      return null;
    }
  }

  static hasApiKey(provider: AIProvider): boolean {
    return Boolean(this.getApiKey(provider)?.trim());
  }

  static getConfiguredProviders(): Record<AIProvider, boolean> {
    return {
      anthropic: this.hasApiKey('anthropic'),
      openai: this.hasApiKey('openai'),
      gemini: this.hasApiKey('gemini'),
      openrouter: this.hasApiKey('openrouter'),
    };
  }

  // ========================================================
  // 2. LIVE BROWSER LLM STREAMING & KEY VERIFICATION
  // ========================================================

  static abortLLM(executionId: string): boolean {
    const controller = this.activeControllers.get(executionId);
    if (controller) {
      controller.abort();
      this.activeControllers.delete(executionId);
      return true;
    }
    return false;
  }

  static async testApiKey(provider: AIProvider): Promise<{ success: boolean; message: string }> {
    const key = this.getApiKey(provider);
    if (!key || !key.trim()) {
      return {
        success: false,
        message: `No API key configured for ${getProviderDisplayName(provider)}. Please enter and save a valid key first.`,
      };
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 12000);

    let probeModel = 'gpt-4o-mini';
    if (provider === 'anthropic') probeModel = 'claude-3-5-haiku-20241022';
    else if (provider === 'openai') probeModel = 'gpt-4o-mini';
    else if (provider === 'gemini') probeModel = 'gemini-2.5-flash';
    else if (provider === 'openrouter') probeModel = 'meta-llama/llama-3.3-70b-instruct';

    try {
      await this.executeStreamInternal(
        {
          executionId: `web-test-${Date.now()}`,
          provider,
          model: probeModel,
          messages: [{ role: 'user', content: 'Ping' }],
        },
        key,
        () => {
          controller.abort();
        },
        controller.signal
      );
      clearTimeout(timeout);
      return { success: true, message: `${getProviderDisplayName(provider)} API key verified successfully!` };
    } catch (err: any) {
      clearTimeout(timeout);
      if (err.name === 'AbortError') {
        return { success: true, message: `${getProviderDisplayName(provider)} API key verified successfully!` };
      }
      return { success: false, message: err.message || 'Key verification failed' };
    }
  }

  static streamLLM(
    options: StreamLLMOptions,
    onChunk: (chunk: string) => void,
    onEnd: (fullText: string) => void,
    onError: (errorMessage: string) => void
  ): () => void {
    const { executionId, provider } = options;
    const apiKey = this.getApiKey(provider);

    if (!apiKey || !apiKey.trim()) {
      onError(
        `Missing API Key: No API key is configured for ${getProviderDisplayName(provider)}. Please open Settings (top-right gear icon) to add your key.`
      );
      return () => {};
    }

    const controller = new AbortController();
    this.activeControllers.set(executionId, controller);

    this.executeStreamInternal(options, apiKey, onChunk, controller.signal)
      .then((fullText) => {
        this.activeControllers.delete(executionId);
        onEnd(fullText);
      })
      .catch((err: any) => {
        this.activeControllers.delete(executionId);
        if (err.name === 'AbortError') {
          onEnd('(Request cancelled)');
          return;
        }
        onError(sanitizeSensitiveOutput(err.message || 'Unknown provider error occurred'));
      });

    return () => {
      this.abortLLM(executionId);
    };
  }

  private static async executeStreamInternal(
    options: StreamLLMOptions,
    apiKey: string,
    onChunk: (chunk: string) => void,
    signal: AbortSignal
  ): Promise<string> {
    const { provider, model, systemPrompt, messages } = options;

    switch (provider) {
      case 'anthropic': {
        const anthropicMessages = messages
          .filter((m) => m.role === 'user' || m.role === 'assistant')
          .map((m) => ({ role: m.role, content: m.content }));
        const body: Record<string, any> = {
          model,
          max_tokens: 4096,
          messages: anthropicMessages,
          stream: true,
        };
        if (systemPrompt) body.system = systemPrompt;

        const response = await fetch('https://api.anthropic.com/v1/messages', {
          method: 'POST',
          headers: {
            'x-api-key': apiKey,
            'anthropic-version': '2023-06-01',
            'anthropic-dangerous-direct-browser-access': 'true',
            'content-type': 'application/json',
          },
          body: JSON.stringify(body),
          signal,
        });
        if (!response.ok) {
          const errJson = await response.json().catch(() => ({}));
          throw new Error(mapProviderError('anthropic', model, response.status, errJson, response.statusText));
        }
        return this.parseSSEStream(response, (data) => {
          if (data.type === 'content_block_delta' && data.delta?.type === 'text_delta') {
            const text = data.delta.text || '';
            if (text) onChunk(text);
            return text;
          }
          return '';
        });
      }

      case 'openai': {
        const formatted: any[] = [];
        if (systemPrompt) formatted.push({ role: 'system', content: systemPrompt });
        messages.forEach((m) => formatted.push({ role: m.role, content: m.content }));

        const response = await fetch('https://api.openai.com/v1/chat/completions', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${apiKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ model, messages: formatted, stream: true }),
          signal,
        });
        if (!response.ok) {
          const errJson = await response.json().catch(() => ({}));
          throw new Error(mapProviderError('openai', model, response.status, errJson, response.statusText));
        }
        return this.parseSSEStream(response, (data) => {
          const delta = data.choices?.[0]?.delta?.content;
          if (delta) {
            onChunk(delta);
            return delta;
          }
          return '';
        });
      }

      case 'gemini': {
        const contents = messages.map((m) => ({
          role: m.role === 'assistant' ? 'model' : 'user',
          parts: [{ text: m.content }],
        }));
        const body: Record<string, any> = { contents };
        if (systemPrompt) {
          body.systemInstruction = { parts: [{ text: systemPrompt }] };
        }
        const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:streamGenerateContent?alt=sse`;
        const response = await fetch(url, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-goog-api-key': apiKey,
          },
          body: JSON.stringify(body),
          signal,
        });
        if (!response.ok) {
          const errJson = await response.json().catch(() => ({}));
          throw new Error(mapProviderError('gemini', model, response.status, errJson, response.statusText));
        }
        return this.parseSSEStream(response, (data) => {
          const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
          if (text) {
            onChunk(text);
            return text;
          }
          return '';
        });
      }

      case 'openrouter': {
        const formatted: any[] = [];
        if (systemPrompt) formatted.push({ role: 'system', content: systemPrompt });
        messages.forEach((m) => formatted.push({ role: m.role, content: m.content }));

        const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${apiKey}`,
            'Content-Type': 'application/json',
            'HTTP-Referer': window.location.origin,
            'X-Title': 'Dual AI Workspace',
          },
          body: JSON.stringify({ model, messages: formatted, stream: true }),
          signal,
        });
        if (!response.ok) {
          const errJson = await response.json().catch(() => ({}));
          throw new Error(mapProviderError('openrouter', model, response.status, errJson, response.statusText));
        }
        return this.parseSSEStream(response, (data) => {
          const delta = data.choices?.[0]?.delta?.content;
          if (delta) {
            onChunk(delta);
            return delta;
          }
          return '';
        });
      }

      default:
        throw new Error(`Unsupported AI provider: ${provider}`);
    }
  }

  private static async parseSSEStream(
    response: Response,
    extractor: (parsedData: any) => string
  ): Promise<string> {
    if (!response.body) throw new Error('Response body is empty');
    const reader = response.body.getReader();
    const decoder = new TextDecoder('utf-8');
    let accumulatedText = '';
    let buffer = '';

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop() || '';

      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed || trimmed.startsWith(':')) continue;
        if (trimmed.startsWith('data: ')) {
          const dataStr = trimmed.slice(6).trim();
          if (dataStr === '[DONE]') continue;
          try {
            const parsed = JSON.parse(dataStr);
            const delta = extractor(parsed);
            if (delta) accumulatedText += delta;
          } catch {
            // Ignore partial chunk
          }
        }
      }
    }
    return accumulatedText;
  }

  // ========================================================
  // 3. LOCAL FOLDER (FILE SYSTEM ACCESS API) & VIRTUAL FS
  // ========================================================

  static hasMountedLocalFolder(): boolean {
    return Boolean(this.mountedDirHandle);
  }

  static getMountedFolderName(): string | null {
    return this.mountedDirName;
  }

  static async openDirectory(): Promise<string | null> {
    if (typeof (window as any).showDirectoryPicker === 'function') {
      try {
        const dirHandle = await (window as any).showDirectoryPicker({ mode: 'readwrite' });
        this.mountedDirHandle = dirHandle;
        this.mountedDirName = dirHandle.name;
        return dirHandle.name;
      } catch (err: any) {
        if (err.name === 'AbortError') return null;
      }
    }
    return prompt('Enter workspace folder name or path:', './workspace');
  }

  private static normalizeRelativePath(filePath: string): string[] {
    let cleaned = filePath.replace(/\\/g, '/').replace(/^\.\//, '').replace(/^\/+/, '');
    if (this.mountedDirName && cleaned.startsWith(`${this.mountedDirName}/`)) {
      cleaned = cleaned.slice(this.mountedDirName.length + 1);
    }
    return cleaned.split('/').filter(Boolean);
  }

  private static async resolveFileHandle(filePath: string, create = false): Promise<any> {
    if (!this.mountedDirHandle) throw new Error('No local directory mounted');
    const parts = this.normalizeRelativePath(filePath);
    if (parts.length === 0) throw new Error('Invalid file path');
    let dir = this.mountedDirHandle;
    for (let i = 0; i < parts.length - 1; i++) {
      dir = await dir.getDirectoryHandle(parts[i], { create });
    }
    return dir.getFileHandle(parts[parts.length - 1], { create });
  }

  private static getVirtualIndex(): string[] {
    try {
      const raw = localStorage.getItem(VIRTUAL_FS_INDEX);
      if (raw) return JSON.parse(raw);
    } catch {
      // Ignore
    }
    return [];
  }

  private static saveVirtualIndex(paths: string[]): void {
    try {
      localStorage.setItem(VIRTUAL_FS_INDEX, JSON.stringify(Array.from(new Set(paths))));
    } catch {
      // Ignore
    }
  }

  static async exists(targetPath: string): Promise<boolean> {
    if (this.mountedDirHandle) {
      try {
        await this.resolveFileHandle(targetPath, false);
        return true;
      } catch {
        return false;
      }
    }
    return localStorage.getItem(`${VIRTUAL_FS_PREFIX}${targetPath}`) !== null;
  }

  static async readFile(filePath: string): Promise<{ success: boolean; content?: string; error?: string }> {
    if (this.mountedDirHandle) {
      try {
        const handle = await this.resolveFileHandle(filePath, false);
        const file = await handle.getFile();
        const content = await file.text();
        return { success: true, content };
      } catch (err: any) {
        return { success: false, error: err.message || 'Unable to read local file' };
      }
    }

    const mem = localStorage.getItem(`${VIRTUAL_FS_PREFIX}${filePath}`);
    if (mem !== null) return { success: true, content: mem };
    return {
      success: false,
      error: `File "${filePath}" not found. Click the folder selector in the top bar to mount a local folder, or ask the Coding Agent to create it.`,
    };
  }

  static async writeFile(filePath: string, content: string): Promise<{ success: boolean; error?: string }> {
    if (this.mountedDirHandle) {
      try {
        const handle = await this.resolveFileHandle(filePath, true);
        const writable = await handle.createWritable();
        await writable.write(content);
        await writable.close();
        return { success: true };
      } catch (err: any) {
        return { success: false, error: err.message || 'Failed to write local file' };
      }
    }

    localStorage.setItem(`${VIRTUAL_FS_PREFIX}${filePath}`, content);
    this.saveVirtualIndex([...this.getVirtualIndex(), filePath]);
    return { success: true };
  }

  static async replaceInFile(filePath: string, search: string, replace: string): Promise<{ success: boolean; error?: string }> {
    const readRes = await this.readFile(filePath);
    if (!readRes.success || typeof readRes.content !== 'string') {
      return { success: false, error: readRes.error || 'File not found' };
    }
    if (!readRes.content.includes(search)) {
      return { success: false, error: 'Target string not found in file' };
    }
    return this.writeFile(filePath, readRes.content.replace(search, replace));
  }

  static async deleteFile(filePath: string): Promise<{ success: boolean; error?: string }> {
    if (this.mountedDirHandle) {
      try {
        const parts = this.normalizeRelativePath(filePath);
        if (parts.length === 0) return { success: false, error: 'Invalid path' };
        let dir = this.mountedDirHandle;
        for (let i = 0; i < parts.length - 1; i++) {
          dir = await dir.getDirectoryHandle(parts[i], { create: false });
        }
        await dir.removeEntry(parts[parts.length - 1]);
        return { success: true };
      } catch (err: any) {
        return { success: false, error: err.message };
      }
    }

    localStorage.removeItem(`${VIRTUAL_FS_PREFIX}${filePath}`);
    this.saveVirtualIndex(this.getVirtualIndex().filter((p) => p !== filePath));
    return { success: true };
  }

  static async listDirectory(maxDepth: number = 2): Promise<{ success: boolean; tree?: FileEntry[]; error?: string }> {
    if (this.mountedDirHandle) {
      try {
        const scan = async (dirHandle: any, prefix: string, depth: number): Promise<FileEntry[]> => {
          if (depth > maxDepth) return [];
          const entries: FileEntry[] = [];
          for await (const [name, handle] of dirHandle.entries()) {
            if (['node_modules', '.git', 'dist', 'release'].includes(name)) continue;
            const relPath = prefix ? `${prefix}/${name}` : name;
            if (handle.kind === 'directory') {
              const children = await scan(handle, relPath, depth + 1);
              entries.push({ name, path: relPath, isDirectory: true, children });
            } else {
              entries.push({ name, path: relPath, isDirectory: false });
            }
          }
          return entries.sort((a, b) => Number(b.isDirectory) - Number(a.isDirectory) || a.name.localeCompare(b.name));
        };
        const tree = await scan(this.mountedDirHandle, '', 1);
        return { success: true, tree };
      } catch (err: any) {
        return { success: false, error: err.message };
      }
    }

    // Build tree from persisted virtual FS paths
    const paths = this.getVirtualIndex();
    const tree: FileEntry[] = paths.map((p) => ({
      name: p.split('/').pop() || p,
      path: p,
      isDirectory: false,
    }));
    return { success: true, tree };
  }

  static async executeBrowserCommand(command: string): Promise<TerminalResult> {
    const trimmed = command.trim();
    if (trimmed === 'ls' || trimmed === 'dir') {
      const res = await this.listDirectory(2);
      const names = (res.tree || []).map((f) => (f.isDirectory ? `${f.name}/` : f.name)).join('\n');
      return {
        success: true,
        exitCode: 0,
        stdout: names || '(Workspace folder is empty)',
        stderr: '',
      };
    }

    return {
      success: false,
      exitCode: 1,
      stdout: '',
      stderr:
        'Native shell commands require the Dual AI Workspace Desktop App (Electron). In Web Browser mode, file reading/writing/listing and live AI streams are fully operational.',
    };
  }
}
