import { AIProvider } from '../types';

export interface LLMMessage {
  role: 'user' | 'assistant' | 'system';
  content: string;
}

export interface StreamCompletionOptions {
  provider: AIProvider;
  model: string;
  apiKey: string;
  systemPrompt?: string;
  messages: LLMMessage[];
  signal?: AbortSignal;
  onChunk: (chunk: string) => void;
  onComplete?: (fullText: string) => void;
  onError?: (error: Error) => void;
}

export class LLMClientService {
  /**
   * Main streaming completion entry point supporting all 4 providers
   */
  static async streamCompletion(options: StreamCompletionOptions): Promise<string> {
    const { provider, model, apiKey, systemPrompt, messages, signal, onChunk, onComplete, onError } = options;

    if (!apiKey || !apiKey.trim()) {
      const err = new Error(`No API key provided for ${provider}. Please configure it in Settings.`);
      onError?.(err);
      throw err;
    }

    try {
      let fullText = '';

      switch (provider) {
        case 'anthropic':
          fullText = await this.streamAnthropic({
            model,
            apiKey,
            systemPrompt,
            messages,
            signal,
            onChunk,
          });
          break;

        case 'openai':
          fullText = await this.streamOpenAI({
            model,
            apiKey,
            systemPrompt,
            messages,
            signal,
            onChunk,
          });
          break;

        case 'gemini':
          fullText = await this.streamGemini({
            model,
            apiKey,
            systemPrompt,
            messages,
            signal,
            onChunk,
          });
          break;

        case 'openrouter':
          fullText = await this.streamOpenRouter({
            model,
            apiKey,
            systemPrompt,
            messages,
            signal,
            onChunk,
          });
          break;

        default:
          throw new Error(`Unsupported provider: ${provider}`);
      }

      onComplete?.(fullText);
      return fullText;
    } catch (err: any) {
      if (err.name === 'AbortError') {
        console.log('Stream aborted by user');
        return '';
      }
      onError?.(err);
      throw err;
    }
  }

  /**
   * Tests validity of an API key with a fast probe
   */
  static async testApiKey(provider: AIProvider, apiKey: string): Promise<{ success: boolean; message: string }> {
    if (!apiKey || !apiKey.trim()) {
      return { success: false, message: 'Key is empty' };
    }

    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 12000);

      let probeModel = '';
      if (provider === 'anthropic') probeModel = 'claude-3-5-haiku-20241022';
      else if (provider === 'openai') probeModel = 'gpt-4o-mini';
      else if (provider === 'gemini') probeModel = 'gemini-2.5-flash';
      else if (provider === 'openrouter') probeModel = 'meta-llama/llama-3.3-70b-instruct';

      let received = '';
      await this.streamCompletion({
        provider,
        model: probeModel,
        apiKey: apiKey.trim(),
        messages: [{ role: 'user', content: 'Ping' }],
        signal: controller.signal,
        onChunk: (c) => {
          received += c;
          if (received.length > 0) {
            controller.abort(); // Verified immediately on first chunk
          }
        },
      });

      clearTimeout(timeoutId);
      return { success: true, message: 'API key verified successfully!' };
    } catch (err: any) {
      if (err.name === 'AbortError') {
        return { success: true, message: 'API key verified successfully!' };
      }
      return { success: false, message: err.message || 'Key verification failed' };
    }
  }

  // --- ANTHROPIC IMPLEMENTATION ---
  private static async streamAnthropic(params: {
    model: string;
    apiKey: string;
    systemPrompt?: string;
    messages: LLMMessage[];
    signal?: AbortSignal;
    onChunk: (chunk: string) => void;
  }): Promise<string> {
    const { model, apiKey, systemPrompt, messages, signal, onChunk } = params;

    // Filter out system messages into Anthropic's top-level system parameter
    const anthropicMessages = messages
      .filter((m) => m.role === 'user' || m.role === 'assistant')
      .map((m) => ({
        role: m.role as 'user' | 'assistant',
        content: m.content,
      }));

    const body: Record<string, any> = {
      model,
      max_tokens: 4096,
      messages: anthropicMessages,
      stream: true,
    };

    if (systemPrompt) {
      body.system = systemPrompt;
    }

    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
        'content-type': 'application/json',
        'anthropic-dangerous-direct-browser-access': 'true',
      },
      body: JSON.stringify(body),
      signal,
    });

    if (!response.ok) {
      const errJson = await response.json().catch(() => ({}));
      const msg = errJson.error?.message || `Anthropic error ${response.status}: ${response.statusText}`;
      throw new Error(msg);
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

  // --- OPENAI IMPLEMENTATION ---
  private static async streamOpenAI(params: {
    model: string;
    apiKey: string;
    systemPrompt?: string;
    messages: LLMMessage[];
    signal?: AbortSignal;
    onChunk: (chunk: string) => void;
  }): Promise<string> {
    const { model, apiKey, systemPrompt, messages, signal, onChunk } = params;

    const formattedMessages: any[] = [];
    if (systemPrompt) {
      formattedMessages.push({ role: 'system', content: systemPrompt });
    }
    messages.forEach((m) => {
      formattedMessages.push({ role: m.role, content: m.content });
    });

    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model,
        messages: formattedMessages,
        stream: true,
      }),
      signal,
    });

    if (!response.ok) {
      const errJson = await response.json().catch(() => ({}));
      const msg = errJson.error?.message || `OpenAI error ${response.status}: ${response.statusText}`;
      throw new Error(msg);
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

  // --- GOOGLE GEMINI IMPLEMENTATION ---
  private static async streamGemini(params: {
    model: string;
    apiKey: string;
    systemPrompt?: string;
    messages: LLMMessage[];
    signal?: AbortSignal;
    onChunk: (chunk: string) => void;
  }): Promise<string> {
    const { model, apiKey, systemPrompt, messages, signal, onChunk } = params;

    // Convert messages to Gemini contents structure
    const contents: any[] = [];

    messages.forEach((m) => {
      const role = m.role === 'assistant' ? 'model' : 'user';
      contents.push({
        role,
        parts: [{ text: m.content }],
      });
    });

    const body: Record<string, any> = {
      contents,
    };

    if (systemPrompt) {
      body.systemInstruction = {
        parts: [{ text: systemPrompt }],
      };
    }

    // Google Gemini streaming endpoint
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:streamGenerateContent?key=${apiKey}&alt=sse`;

    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
      signal,
    });

    if (!response.ok) {
      const errJson = await response.json().catch(() => ({}));
      const msg = errJson.error?.message || `Gemini error ${response.status}: ${response.statusText}`;
      throw new Error(msg);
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

  // --- OPENROUTER IMPLEMENTATION ---
  private static async streamOpenRouter(params: {
    model: string;
    apiKey: string;
    systemPrompt?: string;
    messages: LLMMessage[];
    signal?: AbortSignal;
    onChunk: (chunk: string) => void;
  }): Promise<string> {
    const { model, apiKey, systemPrompt, messages, signal, onChunk } = params;

    const formattedMessages: any[] = [];
    if (systemPrompt) {
      formattedMessages.push({ role: 'system', content: systemPrompt });
    }
    messages.forEach((m) => {
      formattedMessages.push({ role: m.role, content: m.content });
    });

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
        messages: formattedMessages,
        stream: true,
      }),
      signal,
    });

    if (!response.ok) {
      const errJson = await response.json().catch(() => ({}));
      const msg = errJson.error?.message || `OpenRouter error ${response.status}: ${response.statusText}`;
      throw new Error(msg);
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

  // --- HELPER: SSE STREAM PARSER ---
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
            // Ignore partial non-JSON chunks
          }
        }
      }
    }

    return accumulatedText;
  }
}
