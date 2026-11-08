import { AIProvider } from '../types';
import { DesktopBridgeService } from './desktopBridgeService';

export interface LLMMessage {
  role: 'user' | 'assistant' | 'system';
  content: string;
}

export interface StreamCompletionOptions {
  provider: AIProvider;
  model: string;
  systemPrompt?: string;
  messages: LLMMessage[];
  signal?: AbortSignal;
  onChunk: (chunk: string) => void;
  onComplete?: (fullText: string) => void;
  onError?: (error: Error) => void;
}

/**
 * LLMClientService
 * Renderer-side facade for streaming completions.
 * Strictly delegates all provider HTTPS requests to the Electron Main Process over IPC.
 * The renderer never receives, processes, or leaks raw API keys.
 */
export class LLMClientService {
  /**
   * Main streaming completion entry point supporting Anthropic, OpenAI, Gemini, and OpenRouter
   */
  static async streamCompletion(options: StreamCompletionOptions): Promise<string> {
    const { provider, model, systemPrompt, messages, signal, onChunk, onComplete, onError } = options;

    return new Promise<string>((resolve, reject) => {
      const executionId = `stream-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`;
      let accumulatedText = '';

      const cleanup = DesktopBridgeService.streamLLM(
        {
          executionId,
          provider,
          model,
          systemPrompt,
          messages,
        },
        (chunk) => {
          accumulatedText += chunk;
          onChunk(chunk);
        },
        (fullText) => {
          onComplete?.(fullText);
          resolve(fullText);
        },
        (errorMessage) => {
          const err = new Error(errorMessage);
          onError?.(err);
          reject(err);
        }
      );

      // Handle external abort signal
      if (signal) {
        signal.addEventListener('abort', () => {
          cleanup();
          const abortErr = new Error('Request aborted by user');
          abortErr.name = 'AbortError';
          onError?.(abortErr);
          resolve(accumulatedText);
        });
      }
    });
  }

  /**
   * Tests validity of an API key via Electron Main process probe.
   * Does not require raw key in the renderer.
   */
  static async testApiKey(provider: AIProvider): Promise<{ success: boolean; message: string }> {
    return DesktopBridgeService.testApiKey(provider);
  }
}
