import { ModelOption, AIProvider } from '../types';
import { DEFAULT_MODELS } from '../constants/models';
import { DesktopBridgeService } from './desktopBridgeService';

const STORAGE_KEY = 'dual_ai_cached_models';

export class ModelRegistryService {
  /**
   * Loads cached models or defaults
   */
  static getInitialModels(): ModelOption[] {
    try {
      const cached = localStorage.getItem(STORAGE_KEY);
      if (cached) {
        const parsed: ModelOption[] = JSON.parse(cached);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed;
        }
      }
    } catch (e) {
      console.warn('Failed to read cached models:', e);
    }
    return DEFAULT_MODELS;
  }

  /**
   * Persists models in local cache
   */
  static saveModelsToCache(models: ModelOption[]) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(models));
    } catch (e) {
      console.warn('Failed to cache models:', e);
    }
  }

  /**
   * Dynamically fetch models from OpenRouter API via Electron Main IPC.
   * Keeps API key safely isolated in the main process.
   */
  static async fetchOpenRouterModels(): Promise<ModelOption[]> {
    try {
      let rawList: any[] = [];
      if (DesktopBridgeService.isElectron()) {
        rawList = await DesktopBridgeService.fetchOpenRouterModels();
      } else {
        const res = await fetch('https://openrouter.ai/api/v1/models');
        if (res.ok) {
          const data = await res.json();
          rawList = Array.isArray(data?.data) ? data.data : [];
        }
      }

      if (!Array.isArray(rawList) || rawList.length === 0) {
        return [];
      }

      const dynamicModels: ModelOption[] = rawList.map((m: any) => {
        const isToolCapable = 
          m.id.includes('claude') ||
          m.id.includes('gpt-4') ||
          m.id.includes('o3') ||
          m.id.includes('o1') ||
          m.id.includes('gemini') ||
          m.id.includes('mistral') ||
          m.id.includes('qwen') ||
          m.id.includes('deepseek-chat') ||
          (m.description && m.description.toLowerCase().includes('tool'));

        const isVision = 
          m.id.includes('vision') ||
          m.id.includes('4o') ||
          m.id.includes('gemini') ||
          m.id.includes('claude-3') ||
          (m.architecture?.modality?.includes('image'));

        const isReasoning = 
          m.id.includes('r1') ||
          m.id.includes('o3') ||
          m.id.includes('o1') ||
          m.id.includes('reasoning') ||
          m.id.includes('thinking');

        return {
          id: m.id,
          name: m.name || m.id,
          provider: 'openrouter' as AIProvider,
          contextWindow: m.context_length || 128000,
          supportsTools: isToolCapable,
          supportsVision: Boolean(isVision),
          supportsReasoning: Boolean(isReasoning),
          description: m.description ? m.description.slice(0, 140) + '...' : undefined,
          isRecommendedForAgent: isToolCapable && (m.id.includes('claude') || m.id.includes('gpt-4') || m.id.includes('deepseek')),
          isDynamic: true,
          pricing: m.pricing ? {
            promptPerMillion: parseFloat(m.pricing.prompt) * 1000000,
            completionPerMillion: parseFloat(m.pricing.completion) * 1000000,
          } : undefined,
        };
      });

      return dynamicModels;
    } catch (err) {
      console.error('Error fetching OpenRouter models:', err);
      return [];
    }
  }

  /**
   * Validates whether a model has adequate capabilities for Coding Agent
   */
  static validateModelForCodingAgent(model: ModelOption): {
    isValid: boolean;
    warning?: string;
  } {
    if (!model.supportsTools) {
      return {
        isValid: false,
        warning: `"${model.name}" does not reliably support function/tool calling. The Coding Agent requires tool calling to read/write files and run commands.`,
      };
    }
    if (model.contextWindow < 32000) {
      return {
        isValid: true,
        warning: `"${model.name}" has a small context window (${model.contextWindow} tokens). Large codebase operations may encounter truncation.`,
      };
    }
    return { isValid: true };
  }
}
