import React, { useState } from 'react';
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
  Trash2
} from 'lucide-react';
import { useWorkspaceStore } from '../../stores/workspaceStore';
import { AIProvider } from '../../types';
import { KeyVaultService } from '../../services/keyVaultService';
import { LLMClientService } from '../../services/llmClientService';

export const SettingsModal: React.FC = () => {
  const { isSettingsOpen, setIsSettingsOpen, apiKeys, setApiKey } = useWorkspaceStore();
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

  if (!isSettingsOpen) return null;

  const toggleShowKey = (provider: AIProvider) => {
    setShowKeys((prev) => ({ ...prev, [provider]: !prev[provider] }));
  };

  const handleKeyChange = (provider: AIProvider, value: string) => {
    setApiKey(provider, value);
    KeyVaultService.saveKey(provider, value);
    // Reset test status on change
    setTestingStatus((prev) => ({
      ...prev,
      [provider]: { testing: false },
    }));
  };

  const handleTestKey = async (provider: AIProvider) => {
    const key = apiKeys[provider];
    if (!key || !key.trim()) {
      setTestingStatus((prev) => ({
        ...prev,
        [provider]: {
          testing: false,
          result: { success: false, message: 'Please enter a key first' },
        },
      }));
      return;
    }

    setTestingStatus((prev) => ({
      ...prev,
      [provider]: { testing: true },
    }));

    const result = await LLMClientService.testApiKey(provider, key);

    setTestingStatus((prev) => ({
      ...prev,
      [provider]: { testing: false, result },
    }));
  };

  const handleSave = () => {
    Object.entries(apiKeys).forEach(([prov, key]) => {
      KeyVaultService.saveKey(prov as AIProvider, key);
    });
    setSavedSuccess(true);
    setTimeout(() => {
      setSavedSuccess(false);
      setIsSettingsOpen(false);
    }, 700);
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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
      <div className="bg-[#161b22] border border-[#30363d] rounded-xl w-full max-w-2xl flex flex-col shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        {/* Modal Header */}
        <div className="px-5 py-3.5 border-b border-[#21262d] flex items-center justify-between bg-[#0d1117]">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-blue-950 border border-blue-700/60 flex items-center justify-center">
              <KeyRound className="w-4 h-4 text-blue-400" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-white">
                BYOK API Key Vault & Provider Integration
              </h2>
              <p className="text-[11px] text-[#8b949e]">
                Connect your personal API credentials. Direct provider calls, zero proxy markup.
              </p>
            </div>
          </div>

          <button
            onClick={() => setIsSettingsOpen(false)}
            className="p-1 rounded text-[#8b949e] hover:text-white hover:bg-[#21262d] transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Security Notice */}
        <div className="mx-5 mt-4 p-3 bg-blue-950/40 border border-blue-800/60 rounded-lg flex items-start gap-2.5 text-xs text-blue-200">
          <ShieldCheck className="w-4 h-4 text-blue-400 flex-shrink-0 mt-0.5" />
          <div>
            <span className="font-semibold">Local Storage Security:</span> Keys are stored exclusively in your local machine's encrypted vault. They are never sent to our cloud servers or database.
          </div>
        </div>

        {/* Providers Input List */}
        <div className="p-5 space-y-4 overflow-y-auto max-h-[60vh]">
          {providersConfig.map((prov) => {
            const status = testingStatus[prov.id];
            const hasKey = Boolean(apiKeys[prov.id]?.trim());

            return (
              <div key={prov.id} className="bg-[#0d1117] border border-[#30363d] rounded-lg p-3.5 space-y-2.5">
                <div className="flex items-center justify-between">
                  <div>
                    <span className="text-xs font-semibold text-white">{prov.name}</span>
                    <span className="text-[11px] text-[#8b949e] ml-2 font-mono">({prov.hint})</span>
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
                      placeholder={`Enter ${prov.name} API Key (${prov.keyPrefix})`}
                      value={apiKeys[prov.id] || ''}
                      onChange={(e) => handleKeyChange(prov.id, e.target.value)}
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

                  {/* Test Key Button */}
                  <button
                    onClick={() => handleTestKey(prov.id)}
                    disabled={status.testing || !hasKey}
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
                    className={`text-[11px] font-mono px-2.5 py-1 rounded flex items-center gap-1.5 ${
                      status.result.success
                        ? 'bg-emerald-950/60 text-emerald-300 border border-emerald-800'
                        : 'bg-rose-950/60 text-rose-300 border border-rose-800'
                    }`}
                  >
                    {status.result.success ? (
                      <>
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 flex-shrink-0" />
                        <span>{status.result.message}</span>
                      </>
                    ) : (
                      <>
                        <XCircle className="w-3.5 h-3.5 text-rose-400 flex-shrink-0" />
                        <span>{status.result.message}</span>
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
            Keys apply instantly to both AI panels.
          </span>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setIsSettingsOpen(false)}
              className="px-3 py-1.5 text-xs bg-[#21262d] hover:bg-[#30363d] text-[#c9d1d9] rounded font-medium transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={handleSave}
              className="px-4 py-1.5 text-xs bg-blue-600 hover:bg-blue-500 text-white rounded font-medium flex items-center gap-1.5 transition-colors shadow-sm"
            >
              {savedSuccess ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-300" />
                  <span>Saved!</span>
                </>
              ) : (
                <>
                  <Save className="w-3.5 h-3.5" />
                  <span>Save Keys</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
