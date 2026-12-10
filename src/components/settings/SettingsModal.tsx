import React, { useState, useEffect } from 'react';
import { 
  X, 
  KeyRound, 
  ShieldCheck, 
  ExternalLink, 
  Eye, 
  EyeOff, 
  Save, 
  Check, 
  CheckCircle2, 
  XCircle, 
  Loader2,
  Trash2,
  Lock
} from 'lucide-react';
import { useWorkspaceStore } from '../../stores/workspaceStore';
import { AIProvider } from '../../types';
import { LLMClientService } from '../../services/llmClientService';
import { DesktopBridgeService } from '../../services/desktopBridgeService';

export const SettingsModal: React.FC = () => {
  const { 
    isSettingsOpen, 
    setIsSettingsOpen, 
    configuredProviders, 
    saveApiKey, 
    deleteApiKey, 
    refreshConfiguredProviders 
  } = useWorkspaceStore();

  // Temporary staging for keys being edited by user
  const [inputKeys, setInputKeys] = useState<Record<AIProvider, string>>({
    anthropic: '',
    openai: '',
    gemini: '',
    openrouter: '',
  });

  const [showKeys, setShowKeys] = useState<Record<AIProvider, boolean>>({
    anthropic: false,
    openai: false,
    gemini: false,
    openrouter: false,
  });

  const [testingStatus, setTestingStatus] = useState<Record<AIProvider, {
    testing: boolean;
    result?: { success: boolean; message: string };
  }>>({
    anthropic: { testing: false },
    openai: { testing: false },
    gemini: { testing: false },
    openrouter: { testing: false },
  });

  const [savedSuccess, setSavedSuccess] = useState(false);

  useEffect(() => {
    if (isSettingsOpen) {
      refreshConfiguredProviders();
    }
  }, [isSettingsOpen, refreshConfiguredProviders]);

  if (!isSettingsOpen) return null;

  const toggleShowKey = (provider: AIProvider) => {
    setShowKeys((prev) => ({ ...prev, [provider]: !prev[provider] }));
  };

  const handleInputChange = (provider: AIProvider, value: string) => {
    setInputKeys((prev) => ({ ...prev, [provider]: value }));
    // Reset test status on change
    setTestingStatus((prev) => ({
      ...prev,
      [provider]: { testing: false },
    }));
  };

  const validateKeyFormat = (provider: AIProvider, key: string): { valid: boolean; error?: string } => {
    const trimmed = key.trim();
    if (!trimmed) return { valid: false, error: 'Key cannot be empty' };

    switch (provider) {
      case 'anthropic':
        if (!trimmed.startsWith('sk-ant-') || trimmed.length < 20) {
          return { valid: false, error: 'Invalid Anthropic key format: Must start with "sk-ant-" and be at least 20 characters.' };
        }
        break;
      case 'openai':
        if (!trimmed.startsWith('sk-') || trimmed.length < 20) {
          return { valid: false, error: 'Invalid OpenAI key format: Must start with "sk-" and be at least 20 characters.' };
        }
        break;
      case 'gemini':
        if (!trimmed.startsWith('AIza') || trimmed.length < 20) {
          return { valid: false, error: 'Invalid Google Gemini key format: Must start with "AIza" and be at least 20 characters.' };
        }
        break;
      case 'openrouter':
        if (!trimmed.startsWith('sk-or-') || trimmed.length < 20) {
          return { valid: false, error: 'Invalid OpenRouter key format: Must start with "sk-or-" and be at least 20 characters.' };
        }
        break;
    }
    return { valid: true };
  };

  const handleSaveIndividualKey = async (provider: AIProvider) => {
    const key = inputKeys[provider];
    if (!key || !key.trim()) return;

    const validation = validateKeyFormat(provider, key);
    if (!validation.valid) {
      setTestingStatus((prev) => ({
        ...prev,
        [provider]: {
          testing: false,
          result: { success: false, message: validation.error || 'Invalid key format' },
        },
      }));
      return;
    }

    await saveApiKey(provider, key);
    setInputKeys((prev) => ({ ...prev, [provider]: '' }));
    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 2000);
  };

  const handleDeleteKey = async (provider: AIProvider) => {
    await deleteApiKey(provider);
    setInputKeys((prev) => ({ ...prev, [provider]: '' }));
    setTestingStatus((prev) => ({
      ...prev,
      [provider]: { testing: false },
    }));
  };

  const handleTestKey = async (provider: AIProvider) => {
    // If user entered a key in the input field that is not saved yet, save it first after validation
    const pendingKey = inputKeys[provider]?.trim();
    if (pendingKey) {
      const validation = validateKeyFormat(provider, pendingKey);
      if (!validation.valid) {
        setTestingStatus((prev) => ({
          ...prev,
          [provider]: {
            testing: false,
            result: { success: false, message: validation.error || 'Invalid key format' },
          },
        }));
        return;
      }
      await saveApiKey(provider, pendingKey);
      setInputKeys((prev) => ({ ...prev, [provider]: '' }));
    }

    if (!configuredProviders[provider] && !pendingKey) {
      setTestingStatus((prev) => ({
        ...prev,
        [provider]: {
          testing: false,
          result: { success: false, message: 'Please enter and save an API key first' },
        },
      }));
      return;
    }

    setTestingStatus((prev) => ({
      ...prev,
      [provider]: { testing: true },
    }));

    const result = await LLMClientService.testApiKey(provider);

    setTestingStatus((prev) => ({
      ...prev,
      [provider]: { testing: false, result },
    }));
  };

  const handleSaveAll = async () => {
    let hasValidationError = false;

    for (const [prov, key] of Object.entries(inputKeys)) {
      if (key && key.trim()) {
        const validation = validateKeyFormat(prov as AIProvider, key);
        if (!validation.valid) {
          hasValidationError = true;
          setTestingStatus((prev) => ({
            ...prev,
            [prov as AIProvider]: {
              testing: false,
              result: { success: false, message: validation.error || 'Invalid key format' },
            },
          }));
        } else {
          await saveApiKey(prov as AIProvider, key);
        }
      }
    }

    if (hasValidationError) return;

    setInputKeys({
      anthropic: '',
      openai: '',
      gemini: '',
      openrouter: '',
    });
    setSavedSuccess(true);
    setTimeout(() => {
      setSavedSuccess(false);
      setIsSettingsOpen(false);
    }, 800);
  };

  const providersConfig = [
    {
      id: 'anthropic' as AIProvider,
      name: 'Anthropic',
      hint: 'Claude 3.7 Sonnet (Hybrid Reasoning), 3.5 Sonnet & Haiku',
      keyPrefix: 'sk-ant-...',
      link: 'https://console.anthropic.com/settings/keys',
    },
    {
      id: 'openai' as AIProvider,
      name: 'OpenAI',
      hint: 'GPT-4o, o3-mini, GPT-4o Mini',
      keyPrefix: 'sk-proj-...',
      link: 'https://platform.openai.com/api-keys',
    },
    {
      id: 'gemini' as AIProvider,
      name: 'Google Gemini',
      hint: 'Gemini 2.5 Pro & 2.5 Flash (1M Context)',
      keyPrefix: 'AIzaSy...',
      link: 'https://aistudio.google.com/app/apikey',
    },
    {
      id: 'openrouter' as AIProvider,
      name: 'OpenRouter',
      hint: '200+ models: DeepSeek R1, Llama 3.3, Claude, GPT routing',
      keyPrefix: 'sk-or-v1-...',
      link: 'https://openrouter.ai/keys',
    },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 animate-in fade-in duration-200">
      <div className="bg-[#161b22] border border-[#30363d] rounded-xl w-full max-w-xl shadow-2xl overflow-hidden flex flex-col">
        {/* Modal Header */}
        <div className="px-5 py-4 border-b border-[#30363d] flex items-center justify-between bg-[#0d1117]">
          <div className="flex items-center gap-2.5">
            <div className="p-1.5 rounded-md bg-blue-950/60 border border-blue-800 text-blue-400">
              <KeyRound className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-white">BYOK Provider Settings</h2>
              <p className="text-[11px] text-[#8b949e]">Configure your own API keys for live AI model execution</p>
            </div>
          </div>
          <button
            onClick={() => setIsSettingsOpen(false)}
            className="text-[#8b949e] hover:text-white p-1 rounded hover:bg-[#21262d] transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Security Notice */}
        <div className="mx-5 mt-4 p-3 bg-emerald-950/40 border border-emerald-800/60 rounded-lg flex items-start gap-2.5 text-xs text-emerald-200">
          <ShieldCheck className="w-4 h-4 text-emerald-400 flex-shrink-0 mt-0.5" />
          {DesktopBridgeService.isElectron() ? (
            <div>
              <span className="font-semibold">OS Keychain Security (Electron safeStorage):</span> Keys are encrypted and stored exclusively in your local operating system keychain (DPAPI). Plaintext keys are never written to localStorage or exposed over IPC.
            </div>
          ) : (
            <div>
              <span className="font-semibold">Browser Session Security (BYOK):</span> API keys are stored strictly in memory for this browser session (<code className="text-emerald-300">sessionStorage</code>), never saved to persistent disk, and sent directly over HTTPS to your selected AI provider.
            </div>
          )}
        </div>

        {/* Providers Input List */}
        <div className="p-5 space-y-4 overflow-y-auto max-h-[60vh]">
          {providersConfig.map((prov) => {
            const status = testingStatus[prov.id];
            const isConfigured = Boolean(configuredProviders[prov.id]);
            const hasInputValue = Boolean(inputKeys[prov.id]?.trim());

            return (
              <div key={prov.id} className="bg-[#0d1117] border border-[#30363d] rounded-lg p-3.5 space-y-2.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-white">{prov.name}</span>
                    <span className="text-[11px] text-[#8b949e] font-mono">({prov.hint})</span>
                    {isConfigured && (
                      <span className="flex items-center gap-1 text-[10px] font-mono bg-emerald-950/80 text-emerald-300 border border-emerald-800/80 px-2 py-0.5 rounded-full">
                        <Lock className="w-2.5 h-2.5 text-emerald-400" />
                        {DesktopBridgeService.isElectron() ? 'OS Keychain' : 'Session Vault'}
                      </span>
                    )}
                  </div>
                  <a
                    href={prov.link}
                    target="_blank"
                    rel="noreferrer"
                    className="text-[11px] text-blue-400 hover:text-blue-300 flex items-center gap-1 font-mono transition-colors"
                  >
                    <span>Get Key</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>

                <div className="flex items-center gap-2">
                  <div className="relative flex-1 flex items-center">
                    <input
                      type={showKeys[prov.id] ? 'text' : 'password'}
                      placeholder={
                        isConfigured 
                          ? '●●●●●●●●●●●●●●●● (Configured - enter new key to replace)' 
                          : `Enter ${prov.name} API Key (${prov.keyPrefix})`
                      }
                      value={inputKeys[prov.id] || ''}
                      onChange={(e) => handleInputChange(prov.id, e.target.value)}
                      className="w-full bg-[#161b22] border border-[#30363d] focus:border-blue-500 rounded px-3 py-1.5 text-xs font-mono text-white placeholder-[#6e7681] pr-9 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => toggleShowKey(prov.id)}
                      className="absolute right-2.5 text-[#8b949e] hover:text-white transition-colors"
                    >
                      {showKeys[prov.id] ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    </button>
                  </div>

                  {/* Save Individual Key Button (if user entered text) */}
                  {hasInputValue && (
                    <button
                      onClick={() => handleSaveIndividualKey(prov.id)}
                      className="flex items-center gap-1 px-2.5 py-1.5 bg-blue-600 hover:bg-blue-500 text-white rounded text-xs font-mono transition-colors"
                      title="Save this key to OS Keychain"
                    >
                      <Save className="w-3 h-3" />
                      <span>Save</span>
                    </button>
                  )}

                  {/* Delete Key Button (if configured) */}
                  {isConfigured && !hasInputValue && (
                    <button
                      onClick={() => handleDeleteKey(prov.id)}
                      className="flex items-center p-1.5 text-[#8b949e] hover:text-rose-400 hover:bg-rose-950/40 rounded transition-colors"
                      title="Remove key from OS Keychain"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}

                  {/* Test Key Button */}
                  <button
                    onClick={() => handleTestKey(prov.id)}
                    disabled={status.testing || (!isConfigured && !hasInputValue)}
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-[#21262d] hover:bg-[#30363d] disabled:opacity-40 disabled:pointer-events-none text-white rounded text-xs font-mono transition-colors whitespace-nowrap border border-[#30363d]"
                    title="Probe key validity with provider API"
                  >
                    {status.testing ? (
                      <>
                        <Loader2 className="w-3 h-3 animate-spin text-blue-400" />
                        <span>Testing...</span>
                      </>
                    ) : (
                      <span>Test Key</span>
                    )}
                  </button>
                </div>

                {/* Test Feedback Result */}
                {status.result && (
                  <div
                    className={`text-[11px] font-mono px-2.5 py-1.5 rounded flex items-start gap-1.5 ${
                      status.result.success
                        ? 'bg-emerald-950/60 text-emerald-300 border border-emerald-800'
                        : 'bg-rose-950/60 text-rose-300 border border-rose-800'
                    }`}
                  >
                    {status.result.success ? (
                      <>
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 flex-shrink-0 mt-0.5" />
                        <span>{status.result.message}</span>
                      </>
                    ) : (
                      <>
                        <XCircle className="w-3.5 h-3.5 text-rose-400 flex-shrink-0 mt-0.5" />
                        <span className="break-words">{status.result.message}</span>
                      </>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Modal Footer */}
        <div className="px-5 py-3 border-t border-[#21262d] bg-[#0d1117] flex items-center justify-between">
          <span className="text-[11px] font-mono text-[#8b949e]">
            {Object.values(configuredProviders).filter(Boolean).length} / {providersConfig.length} providers configured
          </span>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setIsSettingsOpen(false)}
              className="px-3.5 py-1.5 rounded text-xs font-mono text-[#8b949e] hover:text-white hover:bg-[#21262d] transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={handleSaveAll}
              className="flex items-center gap-1.5 px-4 py-1.5 bg-blue-600 hover:bg-blue-500 text-white rounded text-xs font-semibold shadow-sm transition-all"
            >
              {savedSuccess ? (
                <>
                  <Check className="w-3.5 h-3.5 text-white" />
                  <span>Saved!</span>
                </>
              ) : (
                <>
                  <Save className="w-3.5 h-3.5" />
                  <span>Save All</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
