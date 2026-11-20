import React, { useState, useMemo } from 'react';
import { 
  Cpu, 
  Search, 
  Sparkles, 
  Check, 
  AlertTriangle, 
  RefreshCw, 
  ChevronDown, 
  Layers, 
  ExternalLink,
  ShieldCheck,
  Zap,
  Eye,
  Wrench,
  Brain
} from 'lucide-react';
import { ModelOption, AIProvider } from '../../types';
import { useWorkspaceStore } from '../../stores/workspaceStore';
import { ModelRegistryService } from '../../services/modelRegistryService';

interface EnhancedModelSelectorProps {
  currentModelId: string;
  currentProvider: AIProvider;
  onSelectModel: (modelId: string, provider: AIProvider) => void;
  targetPanel: 'coding_agent' | 'research_assistant';
}

export const EnhancedModelSelector: React.FC<EnhancedModelSelectorProps> = ({
  currentModelId,
  currentProvider,
  onSelectModel,
  targetPanel,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedProviderTab, setSelectedProviderTab] = useState<'all' | AIProvider>('all');
  const [toolsOnlyFilter, setToolsOnlyFilter] = useState(targetPanel === 'coding_agent');

  const { models, setModels, apiKeys, isFetchingModels, fetchModelsFromProviders } = useWorkspaceStore();

  const activeModel = useMemo(() => {
    return models.find((m) => m.id === currentModelId) || {
      id: currentModelId,
      name: currentModelId,
      provider: currentProvider,
      contextWindow: 128000,
      supportsTools: true,
      supportsVision: false,
    };
  }, [models, currentModelId, currentProvider]);

  const filteredModels = useMemo(() => {
    return models.filter((m) => {
      // Provider filter
      if (selectedProviderTab !== 'all' && m.provider !== selectedProviderTab) {
        return false;
      }
      // Tool filter
      if (toolsOnlyFilter && !m.supportsTools) {
        return false;
      }
      // Search query
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase();
        return (
          m.name.toLowerCase().includes(query) ||
          m.id.toLowerCase().includes(query) ||
          (m.description && m.description.toLowerCase().includes(query))
        );
      }
      return true;
    });
  }, [models, selectedProviderTab, toolsOnlyFilter, searchQuery]);

  const handleSelect = (model: ModelOption) => {
    onSelectModel(model.id, model.provider);
    setIsOpen(false);
  };

  const modelValidation = ModelRegistryService.validateModelForCodingAgent(activeModel);

  return (
    <div className="relative">
      {/* Trigger Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-1.5 bg-zinc-900/80 hover:bg-zinc-800 border border-white/[0.08] hover:border-indigo-500/50 text-xs text-zinc-300 rounded-lg px-2.5 py-1 transition-all shadow-sm group"
        title="Change Model & Provider"
      >
        <span className={`w-1.5 h-1.5 rounded-full ${targetPanel === 'coding_agent' ? 'bg-cyan-400' : 'bg-purple-400'}`} />
        <span className="font-mono text-zinc-200 group-hover:text-white font-medium max-w-[130px] truncate text-xs">
          {activeModel.name}
        </span>
        <span className="text-[10px] uppercase font-mono px-1.5 py-0.2 rounded bg-white/[0.04] text-zinc-400 border border-white/[0.06]">
          {activeModel.provider}
        </span>
        <ChevronDown className="w-3 h-3 text-zinc-500 group-hover:text-zinc-300 transition-colors" />
      </button>

      {/* Warning Pill if Incompatible with Coding Agent */}
      {targetPanel === 'coding_agent' && !activeModel.supportsTools && (
        <div className="absolute top-8 left-0 z-30 flex items-center gap-1 bg-amber-950/90 text-amber-300 text-[10px] px-2 py-0.5 rounded-md border border-amber-800 shadow-md whitespace-nowrap">
          <AlertTriangle className="w-3 h-3 text-amber-400 flex-shrink-0" />
          <span>Warning: Model lacks tool calling</span>
        </div>
      )}

      {/* Model Selection Popover */}
      {isOpen && (
        <>
          <div
            className="fixed inset-0 z-40 bg-black/50 backdrop-blur-sm"
            onClick={() => setIsOpen(false)}
          />

          <div className="absolute left-0 top-10 z-50 w-80 sm:w-96 max-w-[calc(100vw-3rem)] bg-[#12131a] border border-white/[0.1] rounded-2xl shadow-2xl overflow-hidden flex flex-col text-xs backdrop-blur-xl animate-in fade-in zoom-in-95 duration-100">
            {/* Header with Search and Dynamic Refresh */}
            <div className="p-3 border-b border-white/[0.06] bg-[#0c0d12]/80 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-white flex items-center gap-1.5 text-xs">
                  <Cpu className="w-3.5 h-3.5 text-indigo-400" /> Select Model ({models.length} available)
                </span>
                <button
                  onClick={() => fetchModelsFromProviders()}
                  disabled={isFetchingModels}
                  className="flex items-center gap-1 text-[11px] text-indigo-400 hover:text-indigo-300 font-mono transition-colors disabled:opacity-50"
                  title="Fetch real-time dynamic model catalog from providers"
                >
                  <RefreshCw className={`w-3 h-3 ${isFetchingModels ? 'animate-spin' : ''}`} />
                  <span>{isFetchingModels ? 'Fetching...' : 'Fetch Dynamic'}</span>
                </button>
              </div>

              {/* Search Bar */}
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-2.5 top-2.5" />
                <input
                  type="text"
                  placeholder="Search models (e.g. claude, gpt-4o, gemini)..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-zinc-900 border border-white/[0.08] focus:border-indigo-500 rounded-xl pl-8 pr-3 py-1.5 text-xs text-white placeholder-zinc-500 focus:outline-none font-mono"
                  autoFocus
                />
              </div>

              {/* Provider Tabs */}
              <div className="flex items-center gap-1 overflow-x-auto pb-0.5 text-[11px] font-mono">
                {(['all', 'anthropic', 'openai', 'gemini', 'openrouter'] as const).map((prov) => (
                  <button
                    key={prov}
                    onClick={() => setSelectedProviderTab(prov)}
                    className={`px-2.5 py-0.5 rounded-full capitalize transition-all ${
                      selectedProviderTab === prov
                        ? 'bg-indigo-600 text-white font-medium shadow-sm'
                        : 'bg-zinc-900/80 hover:bg-zinc-800 text-zinc-400 hover:text-zinc-200 border border-white/[0.04]'
                    }`}
                  >
                    {prov}
                  </button>
                ))}
              </div>

              {/* Filter: Tool Capable Only */}
              <div className="flex items-center justify-between pt-1 text-[11px] text-zinc-400">
                <label className="flex items-center gap-1.5 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={toolsOnlyFilter}
                    onChange={(e) => setToolsOnlyFilter(e.target.checked)}
                    className="rounded bg-zinc-900 border-zinc-700 text-indigo-600 focus:ring-0"
                  />
                  <span>Tool-Calling Compatible Only</span>
                </label>
                <span className="font-mono text-[10px] text-zinc-500">{filteredModels.length} models</span>
              </div>
            </div>

            {/* Model List Viewport */}
            <div className="max-h-80 overflow-y-auto p-2 space-y-1">
              {filteredModels.length === 0 ? (
                <div className="p-6 text-center text-zinc-500 font-mono text-[11px]">
                  No matching models found. Try clearing filters or click "Fetch Dynamic".
                </div>
              ) : (
                filteredModels.map((m) => {
                  const isSelected = m.id === currentModelId;
                  const isCoderIncompatible = targetPanel === 'coding_agent' && !m.supportsTools;

                  return (
                    <button
                      key={`${m.provider}-${m.id}`}
                      onClick={() => handleSelect(m)}
                      className={`w-full text-left p-2.5 rounded-xl border transition-all flex flex-col gap-1 ${
                        isSelected
                          ? 'bg-indigo-950/40 border-indigo-500/60 text-white'
                          : 'bg-zinc-900/50 hover:bg-zinc-800/70 border-white/[0.04] hover:border-white/[0.1] text-zinc-300'
                      } ${isCoderIncompatible ? 'opacity-70' : ''}`}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-1.5 truncate">
                          <span className="font-medium text-xs text-white truncate">{m.name}</span>
                          {m.isRecommendedForAgent && (
                            <span className="text-[9px] px-1.5 py-0.2 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 font-mono">
                              RECOMMENDED
                            </span>
                          )}
                        </div>
                        {isSelected && <Check className="w-3.5 h-3.5 text-indigo-400 flex-shrink-0" />}
                      </div>

                      {/* Capabilities Row */}
                      <div className="flex items-center gap-1.5 text-[10px] font-mono text-zinc-500">
                        <span className="uppercase text-indigo-300 bg-indigo-500/10 border border-indigo-500/20 px-1 rounded">
                          {m.provider}
                        </span>
                        <span>•</span>
                        <span>{(m.contextWindow / 1000).toFixed(0)}k ctx</span>

                        {m.supportsTools ? (
                          <span className="flex items-center gap-0.5 text-emerald-400 ml-1" title="Supports autonomous tool calling">
                            <Wrench className="w-2.5 h-2.5" /> tools
                          </span>
                        ) : (
                          <span className="text-amber-400 text-[9px] ml-1">no tools</span>
                        )}

                        {m.supportsVision && (
                          <span className="flex items-center gap-0.5 text-indigo-400 ml-1" title="Supports multimodal vision">
                            <Eye className="w-2.5 h-2.5" /> vision
                          </span>
                        )}

                        {m.supportsReasoning && (
                          <span className="flex items-center gap-0.5 text-purple-400 ml-1" title="Supports deep reasoning / thinking">
                            <Brain className="w-2.5 h-2.5" /> thinking
                          </span>
                        )}
                      </div>

                      {m.description && (
                        <p className="text-[10px] text-zinc-400 line-clamp-1 font-sans">
                          {m.description}
                        </p>
                      )}
                    </button>
                  );
                })
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
};
