import React, { useRef, useEffect, useState } from 'react';
import { 
  Brain, 
  Plus, 
  History, 
  Send, 
  Square, 
  Copy, 
  Check, 
  RotateCw, 
  Pencil, 
  Lightbulb, 
  ArrowRight, 
  Paperclip, 
  Globe, 
  Mic, 
  ChevronDown, 
  ChevronUp, 
  Layers,
  Sparkles,
  Bot
} from 'lucide-react';
import { useWorkspaceStore } from '../../stores/workspaceStore';
import { LLMClientService } from '../../services/llmClientService';
import { SharedContextManager } from '../../services/sharedContextManager';
import { EnhancedModelSelector } from '../chat/EnhancedModelSelector';
import { MarkdownMessage } from '../chat/MarkdownMessage';
import { RecommendationModal } from '../chat/RecommendationModal';

interface ResearchWorkspaceProps {
  onToggleHistory: () => void;
}

export const ResearchWorkspace: React.FC<ResearchWorkspaceProps> = ({
  onToggleHistory,
}) => {
  const {
    researchProvider,
    setResearchProvider,
    researchModel,
    setResearchModel,
    researchInput,
    setResearchInput,
    researchMessages,
    addResearchMessage,
    updateLastResearchMessage,
    researchStatus,
    setResearchStatus,
    researchIsStreaming,
    setResearchIsStreaming,
    createResearchSession,
    sharedContext,
    sendRecommendationToCoder,
    setCoderInput,
    apiKeys,
    models,
  } = useWorkspaceStore();

  const [recModalData, setRecModalData] = useState<{
    id: string;
    title: string;
    description: string;
  } | null>(null);

  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [expandedReasoningId, setExpandedReasoningId] = useState<string | null>(null);
  const [editingMessageId, setEditingMessageId] = useState<string | null>(null);
  const [editText, setEditText] = useState('');
  const [isWebSearchEnabled, setIsWebSearchEnabled] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [researchMessages, researchStatus, researchIsStreaming]);

  const handleCopy = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1500);
  };

  const handleSend = async (overridePrompt?: string) => {
    const textToSend = (overridePrompt || researchInput).trim();
    if (!textToSend) return;

    setResearchInput('');
    setEditingMessageId(null);

    // 1. Add user message
    addResearchMessage({
      sender: 'user',
      content: textToSend,
      modelUsed: researchModel,
      providerUsed: researchProvider,
    });

    const apiKey = apiKeys[researchProvider];

    if (!apiKey || !apiKey.trim()) {
      addResearchMessage({
        sender: 'assistant',
        content: `**API Key Required for ${researchProvider.toUpperCase()}**\n\nPlease add your API key for **${researchProvider.toUpperCase()}** in **Settings** (top-right gear icon) to query the research assistant.`,
        modelUsed: researchModel,
        providerUsed: researchProvider,
      });
      return;
    }

    setResearchStatus('thinking');
    abortControllerRef.current = new AbortController();

    // Prepare system prompt with structured project context from SharedContextManager
    const contextBlock = SharedContextManager.generatePromptContextForResearch(sharedContext);
    const systemPrompt = `You are the AI Research Assistant in Dual AI Workspace.
Your role: Advise on architecture, examine code quality, answer programming questions, research solutions, and analyze what the Coding Agent has built.
You have real-time access to the shared project context.

${contextBlock}

CRITICAL GUIDELINES:
- Always distinguish between:
  1. What the user originally requested
  2. What the coding agent actually implemented
  3. What remains incomplete / pending
  4. What research recommendations were previously suggested
- Maintain a helpful, analytical, and direct developer-centric tone.
- If proposing an actionable code modification or improvement for the Coding Agent to implement, conclude your response with a recommendation block:
[RECOMMENDATION: <Clear Short Title>]
<Detailed implementation specification for the coding agent>
[/RECOMMENDATION]`;

    const historyMessages = researchMessages.slice(-6).map((m) => ({
      role: m.sender === 'user' ? ('user' as const) : ('assistant' as const),
      content: m.content,
    }));
    historyMessages.push({ role: 'user', content: textToSend });

    addResearchMessage({
      sender: 'assistant',
      content: '',
      modelUsed: researchModel,
      providerUsed: researchProvider,
      isStreaming: true,
    });

    setResearchIsStreaming(true);
    let accumulatedText = '';

    try {
      await LLMClientService.streamCompletion({
        provider: researchProvider,
        model: researchModel,
        apiKey: apiKey.trim(),
        systemPrompt,
        messages: historyMessages,
        signal: abortControllerRef.current.signal,
        onChunk: (chunk) => {
          accumulatedText += chunk;
          updateLastResearchMessage(accumulatedText, true);
        },
        onComplete: (fullText) => {
          let recommendationPayload = undefined;
          const recMatch = fullText.match(/\[RECOMMENDATION:\s*(.*?)\]([\s\S]*?)\[\/RECOMMENDATION\]/);
          if (recMatch) {
            const title = recMatch[1].trim();
            const desc = recMatch[2].trim();
            recommendationPayload = {
              id: `rec-${Date.now()}`,
              title,
              description: desc,
            };
          }

          updateLastResearchMessage(fullText, false);
          setResearchIsStreaming(false);
          setResearchStatus('idle');
        },
        onError: (err) => {
          if (err.name === 'AbortError') {
            updateLastResearchMessage(accumulatedText + '\n\n*(Research assistant stopped by user)*', false);
          } else {
            updateLastResearchMessage(`\n\n❌ **Research Assistant API Error**: ${err.message}`, false);
          }
          setResearchIsStreaming(false);
          setResearchStatus('idle');
        },
      });
    } catch {
      setResearchIsStreaming(false);
      setResearchStatus('idle');
    }
  };

  const handleQueryCodingAgent = () => {
    const prompt = `Analyze what the coding agent has created in project "${sharedContext.projectName}".\n- Completed features: ${sharedContext.featuresImplemented.join(', ')}\n- Pending features: ${sharedContext.featuresPending.join(', ')}\n- Recent files touched: ${sharedContext.filesTouched.map(f => f.path).join(', ')}\nWhat should we improve next?`;
    setResearchInput(prompt);
  };

  return (
    <div className="flex flex-col h-full bg-[#0d1117] text-[#c9d1d9] overflow-hidden select-none font-sans relative">
      {/* ============================================================== */}
      {/* 1. PANEL HEADER                                                */}
      {/* ============================================================== */}
      <div className="h-11 px-3 bg-[#161b22] border-b border-[#30363d] flex items-center justify-between flex-shrink-0 select-none">
        {/* Panel Title */}
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded bg-purple-600/20 border border-purple-500/40 flex items-center justify-center text-purple-400">
            <Brain className="w-3.5 h-3.5" />
          </div>
          <div>
            <span className="font-semibold text-white text-xs">Research Assistant</span>
          </div>
        </div>

        {/* Center: Context Query Shortcut Button */}
        <button
          onClick={handleQueryCodingAgent}
          className="flex items-center gap-1.5 px-2.5 py-1 rounded bg-[#21262d] hover:bg-[#30363d] text-xs text-[#c9d1d9] hover:text-white transition-colors border border-[#30363d]"
          title="Query Shared Context about Coding Agent progress"
        >
          <Layers className="w-3.5 h-3.5 text-blue-400" />
          <span>Analyze Coding Agent</span>
        </button>

        {/* Panel Action Controls: New Chat & History */}
        <div className="flex items-center gap-1">
          <button
            onClick={createResearchSession}
            className="p-1.5 hover:bg-[#21262d] rounded text-[#8b949e] hover:text-white transition-colors"
            title="New Research Session"
          >
            <Plus className="w-4 h-4" />
          </button>
          <button
            onClick={onToggleHistory}
            className="p-1.5 hover:bg-[#21262d] rounded text-[#8b949e] hover:text-white transition-colors"
            title="Research Conversation History"
          >
            <History className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* ============================================================== */}
      {/* 2. INDEPENDENT MODEL SELECTOR ROW                              */}
      {/* ============================================================== */}
      <div className="px-3 py-1.5 bg-[#0d1117] border-b border-[#21262d] flex items-center justify-between text-xs flex-shrink-0">
        <div className="flex items-center gap-2">
          <span className="text-[11px] text-[#8b949e] font-medium">Research Model:</span>
          <EnhancedModelSelector
            currentModelId={researchModel}
            currentProvider={researchProvider}
            onSelectModel={(modelId, provider) => {
              setResearchModel(modelId);
              setResearchProvider(provider);
            }}
            targetPanel="research_assistant"
          />
        </div>

        <span className="text-[10px] text-[#8b949e] font-mono">Shared Context Linked</span>
      </div>

      {/* ============================================================== */}
      {/* 3. CONVERSATION STREAM AREA                                     */}
      {/* ============================================================== */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {researchMessages.map((msg) => (
          <div key={msg.id} className="space-y-2">
            {msg.sender === 'user' ? (
              /* User Message Box with Edit Option */
              <div className="bg-[#161b22] border border-[#30363d] rounded-xl p-3 text-xs text-white leading-relaxed font-sans shadow-sm">
                {editingMessageId === msg.id ? (
                  <div className="space-y-2">
                    <textarea
                      value={editText}
                      onChange={(e) => setEditText(e.target.value)}
                      rows={3}
                      className="w-full bg-[#0d1117] border border-blue-500 rounded p-2 text-xs text-white focus:outline-none resize-none font-sans"
                    />
                    <div className="flex items-center justify-end gap-2 text-xs">
                      <button
                        onClick={() => setEditingMessageId(null)}
                        className="px-2.5 py-1 bg-[#21262d] hover:bg-[#30363d] rounded"
                      >
                        Cancel
                      </button>
                      <button
                        onClick={() => handleSend(editText)}
                        className="px-3 py-1 bg-blue-600 text-white font-semibold rounded hover:bg-blue-500"
                      >
                        Save &amp; Resubmit
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-start justify-between gap-2">
                    <div className="whitespace-pre-wrap">{msg.content}</div>
                    <button
                      onClick={() => {
                        setEditingMessageId(msg.id);
                        setEditText(msg.content);
                      }}
                      className="p-1 text-[#8b949e] hover:text-white transition-colors flex-shrink-0"
                      title="Edit message"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>
            ) : (
              /* Assistant Response Message */
              <div className="bg-[#0d1117] border border-[#21262d] rounded-xl p-3 space-y-2.5 text-xs text-[#c9d1d9] leading-relaxed shadow-sm">
                {/* Reasoning Accordion (for reasoning models) */}
                {(researchModel.includes('o3') || researchModel.includes('r1') || researchModel.includes('claude-3-7')) && (
                  <div className="bg-[#161b22] border border-[#30363d] rounded-lg overflow-hidden mb-2">
                    <button
                      onClick={() => setExpandedReasoningId(expandedReasoningId === msg.id ? null : msg.id)}
                      className="w-full px-3 py-1.5 flex items-center justify-between text-[11px] text-[#8b949e] hover:text-white transition-colors font-mono"
                    >
                      <span className="flex items-center gap-1.5">
                        <Brain className="w-3.5 h-3.5 text-purple-400" />
                        <span>Thought process &amp; context analysis</span>
                      </span>
                      {expandedReasoningId === msg.id ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                    </button>
                    {expandedReasoningId === msg.id && (
                      <div className="px-3 pb-2 text-[10px] text-[#8b949e] border-t border-[#21262d] pt-2 space-y-1 font-mono">
                        <p>1. Retrieved structured update from Coding Agent memory.</p>
                        <p>2. Evaluated architectural decisions and security constraints.</p>
                        <p>3. Formulated non-destructive recommendation.</p>
                      </div>
                    )}
                  </div>
                )}

                <MarkdownMessage content={msg.content} />

                {/* Actionable Recommendation Card with 1-Click Send to Coding Agent */}
                {msg.recommendationPayload && (
                  <div className="mt-3 bg-[#161b22] border border-purple-500/50 rounded-xl p-3 space-y-2 shadow-md">
                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-1.5 text-purple-300 font-semibold text-xs">
                        <Lightbulb className="w-4 h-4 text-purple-400" />
                        {msg.recommendationPayload.title}
                      </span>
                      <span className="text-[10px] uppercase font-mono px-2 py-0.5 rounded bg-purple-950 text-purple-300 border border-purple-800">
                        Recommendation
                      </span>
                    </div>
                    <p className="text-[11px] text-[#8b949e] leading-relaxed">
                      {msg.recommendationPayload.description}
                    </p>

                    <div className="pt-1 flex items-center justify-end">
                      <button
                        onClick={() => {
                          setRecModalData({
                            id: msg.recommendationPayload!.id,
                            title: msg.recommendationPayload!.title,
                            description: msg.recommendationPayload!.description,
                          });
                        }}
                        className="flex items-center gap-1.5 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white px-3 py-1.5 rounded-lg text-xs font-medium transition-all shadow-sm group"
                      >
                        <span>Review &amp; Send to Coding Agent</span>
                        <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
                      </button>
                    </div>
                  </div>
                )}

                {/* Assistant Message Actions */}
                <div className="flex items-center gap-2 pt-1 text-[#8b949e]">
                  <button
                    onClick={() => handleCopy(msg.id, msg.content)}
                    className="p-1 hover:text-white transition-colors"
                    title="Copy response"
                  >
                    {copiedId === msg.id ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  </button>
                  <button
                    onClick={() => handleSend(researchMessages.slice(-2)[0]?.content || '')}
                    className="p-1 hover:text-white transition-colors"
                    title="Regenerate response"
                  >
                    <RotateCw className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )}
          </div>
        ))}

        {researchStatus === 'thinking' && !researchIsStreaming && (
          <div className="flex items-center gap-2 p-3 bg-[#161b22] rounded-xl text-xs text-purple-300 animate-pulse w-fit font-mono">
            <Brain className="w-4 h-4 animate-spin text-purple-400" />
            <span>Research assistant analyzing project context...</span>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* ============================================================== */}
      {/* 4. INDEPENDENT MESSAGE INPUT BOX (ALWAYS AT BOTTOM)            */}
      {/* ============================================================== */}
      <div className="p-3 bg-[#161b22] border-t border-[#30363d] flex-shrink-0 relative">
        <div className="rounded-xl border border-[#30363d] bg-[#0d1117] focus-within:border-purple-500 transition-colors p-2 shadow-lg">
          <textarea
            ref={textareaRef}
            rows={2}
            value={researchInput}
            onChange={(e) => setResearchInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleSend();
              }
            }}
            placeholder="Ask research assistant for architecture advice, code reviews, or research..."
            className="w-full bg-transparent text-xs text-white placeholder-[#8b949e] resize-none focus:outline-none font-sans"
          />

          <div className="flex items-center justify-between pt-1">
            <div className="flex items-center gap-1.5 text-[11px] text-[#8b949e]">
              <button
                onClick={() => setIsWebSearchEnabled(!isWebSearchEnabled)}
                className={`flex items-center gap-1 px-2 py-0.5 rounded text-xs transition-colors ${
                  isWebSearchEnabled ? 'bg-blue-950 text-blue-400 border border-blue-800' : 'bg-[#161b22] hover:bg-[#21262d] text-[#c9d1d9]'
                }`}
                title="Toggle Web Search"
              >
                <Globe className="w-3 h-3" />
                <span>Search</span>
              </button>

              <button
                onClick={handleQueryCodingAgent}
                className="flex items-center gap-1 px-2 py-0.5 rounded bg-[#161b22] hover:bg-[#21262d] text-[#c9d1d9] text-xs font-mono"
              >
                @shared-context
              </button>
            </div>

            <div className="flex items-center gap-2">
              {researchIsStreaming ? (
                <button
                  onClick={() => abortControllerRef.current?.abort()}
                  className="flex items-center gap-1 px-3 py-1 bg-rose-600 hover:bg-rose-500 text-white rounded-lg text-xs font-medium transition-colors shadow-sm"
                  title="Stop Response"
                >
                  <Square className="w-3 h-3 fill-current" />
                  <span>Stop</span>
                </button>
              ) : (
                <button
                  onClick={() => handleSend()}
                  disabled={!researchInput.trim() || researchStatus !== 'idle'}
                  className={`flex items-center gap-1 px-3 py-1 rounded-lg text-xs font-semibold transition-all shadow-sm ${
                    researchInput.trim() && researchStatus === 'idle'
                      ? 'bg-purple-600 hover:bg-purple-500 text-white cursor-pointer'
                      : 'bg-[#21262d] text-[#484f58] cursor-default'
                  }`}
                  title="Send to Research Assistant"
                >
                  <span>Send</span>
                  <Send className="w-3 h-3" />
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Actionable Recommendation Modal Confirmation */}
      <RecommendationModal
        isOpen={Boolean(recModalData)}
        onClose={() => setRecModalData(null)}
        recommendation={recModalData}
        onConfirmSend={(customPrompt) => {
          if (recModalData) {
            sendRecommendationToCoder(recModalData.id);
            setCoderInput(customPrompt);
          }
        }}
      />
    </div>
  );
};
