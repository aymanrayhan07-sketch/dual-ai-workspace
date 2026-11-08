import { SafeKeyVault, AIProviderId } from './safeKeyVault';

export interface LLMMessage {
  role: 'user' | 'assistant' | 'system';
  content: string;
}

export interface StreamOptions {
  executionId: string;
  provider: AIProviderId;
  model: string;
  systemPrompt?: string;
  messages: LLMMessage[];
}

/**
 * Sanitizes URLs, keys, and tokens from error messages or logs.
 */
function sanitizeSensitiveOutput(text: string): string {
  if (!text) return text;
  return text
    .replace(/[?&]key=[^&\s]+/gi, '?key=[REDACTED]')
    .replace(/sk-ant-[a-zA-Z0-9_\-]+/g, '[REDACTED_API_KEY]')
    .replace(/sk-proj-[a-zA-Z0-9_\-]+/g, '[REDACTED_API_KEY]')
    .replace(/sk-[a-zA-Z0-9_\-]{15,}/g, '[REDACTED_API_KEY]')
    .replace(/AIza[0-9A-Za-z\-_]{35}/g, '[REDACTED_API_KEY]')
    .replace(/Bearer\s+[a-zA-Z0-9_\-\.]{15,}/gi, 'Bearer [REDACTED_TOKEN]');
}

/**
 * Maps HTTP status codes, provider error payloads, and network failures
 * into clear, readable messages for developers.
 */
export function mapProviderError(
  provider: AIProviderId,
  model: string,
  status: number,
  errorData: any,
  rawStatusText: string
): string {
  const providerName = getProviderDisplayName(provider);
  const rawErrMsg = errorData?.error?.message || errorData?.message || '';
  const errMsg = sanitizeSensitiveOutput(rawErrMsg);
  const statusText = sanitizeSensitiveOutput(rawStatusText || '');

  // 1. Check for specific quota/billing indicators in message body
  const isQuota = 
    status === 402 || 
    errMsg.toLowerCase().includes('quota') || 
    errMsg.toLowerCase().includes('credits') ||
    errMsg.toLowerCase().includes('insufficient_quota') ||
    errMsg.toLowerCase().includes('billing');

  if (isQuota) {
    return `Insufficient Credits / Billing Issue (402/Quota): Your ${providerName} account has exhausted its quota, has insufficient balance, or requires active payment details. Please check your ${providerName} billing dashboard.`;
  }

  // 2. HTTP Status Code Mapping
  switch (status) {
    case 401:
      return `Authentication Failed (401): The API key configured for ${providerName} is invalid, expired, or revoked. Please update your key in Settings.`;

    case 403:
      return `Access Denied (403): Your ${providerName} API key does not have permission to access model "${model}" or this endpoint. Check model access rights or country restrictions.`;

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
      if (errMsg) {
        return `${providerName} API Error (${status}): ${errMsg}`;
      }
      return `${providerName} API Error (${status}): ${statusText || 'Unexpected response'}`;
  }
}

function getProviderDisplayName(provider: AIProviderId): string {
  switch (provider) {
    case 'anthropic': return 'Anthropic (Claude)';
    case 'openai': return 'OpenAI';
    case 'gemini': return 'Google Gemini';
    case 'openrouter': return 'OpenRouter';
    default: return provider;
  }
}

/**
 * LLMProviderService
 * Runs 100% inside the Electron Main Process.
 * Interacts directly with provider APIs over HTTPS, keeping API keys
 * entirely isolated from the renderer process and DOM.
 */
export class LLMProviderService {
  private static activeStreams = new Map<string, AbortController>();

  /**
   * Aborts an in-flight LLM stream by executionId.
   */
  static abortStream(executionId: string): boolean {
    const controller = this.activeStreams.get(executionId);
    if (controller) {
      controller.abort();
      this.activeStreams.delete(executionId);
      return true;
    }
    return false;
  }

  /**
   * Tests whether an API key works with a lightweight probe.
   */
  static async testApiKey(provider: AIProviderId): Promise<{ success: boolean; message: string }> {
    const key = SafeKeyVault.getKey(provider);
    if (!key || !key.trim()) {
      return {
        success: false,
        message: `No API key configured for ${getProviderDisplayName(provider)}. Please save a valid key first.`,
      };
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 12000);

    let probeModel = '';
    if (provider === 'anthropic') probeModel = 'claude-3-5-haiku-20241022';
    else if (provider === 'openai') probeModel = 'gpt-4o-mini';
    else if (provider === 'gemini') probeModel = 'gemini-2.5-flash';
    else if (provider === 'openrouter') probeModel = 'meta-llama/llama-3.3-70b-instruct';

    try {
      let receivedChunk = false;
      await this.executeStreamInternal(
        {
          executionId: `test-${Date.now()}`,
          provider,
          model: probeModel,
          messages: [{ role: 'user', content: 'Ping' }],
        },
        key,
        () => {
          receivedChunk = true;
          controller.abort(); // Verified immediately on first chunk!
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

  /**
   * Main entry point called by Electron IPC handler.
   */
  static async streamCompletion(
    options: StreamOptions,
    onChunk: (chunk: string) => void,
    onEnd: (fullText: string) => void,
    onError: (errorMessage: string) => void
  ): Promise<void> {
    const { executionId, provider, model } = options;

    const apiKey = SafeKeyVault.getKey(provider);
    if (!apiKey || !apiKey.trim()) {
      const errMsg = `Missing API Key: No API key is configured for ${getProviderDisplayName(provider)}. Please open Settings to add your key or switch to Mock Mode.`;
      onError(errMsg);
      return;
    }

    const controller = new AbortController();
    this.activeStreams.set(executionId, controller);

    try {
      const fullText = await this.executeStreamInternal(options, apiKey, onChunk, controller.signal);
      this.activeStreams.delete(executionId);
      onEnd(fullText);
    } catch (err: any) {
      this.activeStreams.delete(executionId);
      if (err.name === 'AbortError') {
        onEnd('(Request cancelled)');
        return;
      }
      onError(err.message || 'Unknown provider error occurred');
    }
  }

  /**
   * Fetches dynamic model catalog from OpenRouter using stored key if present.
   */
  static async fetchOpenRouterModels(): Promise<any[]> {
    try {
      const key = SafeKeyVault.getKey('openrouter');
      const headers: Record<string, string> = {};
      if (key) {
        headers['Authorization'] = `Bearer ${key}`;
      }

      const res = await fetch('https://openrouter.ai/api/v1/models', { headers });
      if (!res.ok) {
        throw new Error(`OpenRouter returned status ${res.status}`);
      }
      const data: any = await res.json().catch(() => ({}));
      return Array.isArray(data?.data) ? data.data : [];
    } catch (err: any) {
      console.warn('[LLMProviderService] Could not fetch OpenRouter models:', err.message);
      return [];
    }
  }

  // ==========================================
  // INTERNAL PROVIDER STREAM IMPLEMENTATIONS
  // ==========================================

  private static async executeStreamInternal(
    options: StreamOptions,
    apiKey: string,
    onChunk: (chunk: string) => void,
    signal: AbortSignal
  ): Promise<string> {
    const { provider, model, systemPrompt, messages } = options;

    switch (provider) {
      case 'anthropic':
        return this.streamAnthropic(model, apiKey, systemPrompt, messages, onChunk, signal);

      case 'openai':
        return this.streamOpenAI(model, apiKey, systemPrompt, messages, onChunk, signal);

      case 'gemini':
        return this.streamGemini(model, apiKey, systemPrompt, messages, onChunk, signal);

      case 'openrouter':
        return this.streamOpenRouter(model, apiKey, systemPrompt, messages, onChunk, signal);

      default:
        throw new Error(`Unsupported AI provider: ${provider}`);
    }
  }

  // --- 1. ANTHROPIC ---
  private static async streamAnthropic(
    model: string,
    apiKey: string,
    systemPrompt: string | undefined,
    messages: LLMMessage[],
    onChunk: (chunk: string) => void,
    signal: AbortSignal
  ): Promise<string> {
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
        'content-type': 'application/json',
      },
      body: JSON.stringify(body),
      signal,
    });

    if (!response.ok) {
      const errJson = await response.json().catch(() => ({}));
      const mapped = mapProviderError('anthropic', model, response.status, errJson, response.statusText);
      throw new Error(mapped);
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

  // --- 2. OPENAI ---
  private static async streamOpenAI(
    model: string,
    apiKey: string,
    systemPrompt: string | undefined,
    messages: LLMMessage[],
    onChunk: (chunk: string) => void,
    signal: AbortSignal
  ): Promise<string> {
    const formatted: any[] = [];
    if (systemPrompt) formatted.push({ role: 'system', content: systemPrompt });
    messages.forEach((m) => formatted.push({ role: m.role, content: m.content }));

    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model,
        messages: formatted,
        stream: true,
      }),
      signal,
    });

    if (!response.ok) {
      const errJson = await response.json().catch(() => ({}));
      const mapped = mapProviderError('openai', model, response.status, errJson, response.statusText);
      throw new Error(mapped);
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

  // --- 3. GOOGLE GEMINI ---
  private static async streamGemini(
    model: string,
    apiKey: string,
    systemPrompt: string | undefined,
    messages: LLMMessage[],
    onChunk: (chunk: string) => void,
    signal: AbortSignal
  ): Promise<string> {
    const contents: any[] = [];
    messages.forEach((m) => {
      contents.push({
        role: m.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: m.content }],
      });
    });

    const body: Record<string, any> = { contents };
    if (systemPrompt) {
      body.systemInstruction = { parts: [{ text: systemPrompt }] };
    }

    // Google Gemini streaming endpoint - pass API key via x-goog-api-key header (NEVER in URL)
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
      const mapped = mapProviderError('gemini', model, response.status, errJson, response.statusText);
      throw new Error(mapped);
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

  // --- 4. OPENROUTER ---
  private static async streamOpenRouter(
    model: string,
    apiKey: string,
    systemPrompt: string | undefined,
    messages: LLMMessage[],
    onChunk: (chunk: string) => void,
    signal: AbortSignal
  ): Promise<string> {
    const formatted: any[] = [];
    if (systemPrompt) formatted.push({ role: 'system', content: systemPrompt });
    messages.forEach((m) => formatted.push({ role: m.role, content: m.content }));

    const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        'HTTP-Referer': 'https://dual-ai-workspace.local',
        'X-Title': 'Dual AI Workspace',
      },
      body: JSON.stringify({
        model,
        messages: formatted,
        stream: true,
      }),
      signal,
    });

    if (!response.ok) {
      const errJson = await response.json().catch(() => ({}));
      const mapped = mapProviderError('openrouter', model, response.status, errJson, response.statusText);
      throw new Error(mapped);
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

  // --- SSE STREAM DECODER ---
  private static async parseSSEStream(
    response: Response,
    extractor: (parsedData: any) => string
  ): Promise<string> {
    if (!response.body) {
      throw new Error('Response body is empty');
    }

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
            if (delta) {
              accumulatedText += delta;
            }
          } catch {
            // Ignore malformed partial chunks
          }
        }
      }
    }

    return accumulatedText;
  }
}
