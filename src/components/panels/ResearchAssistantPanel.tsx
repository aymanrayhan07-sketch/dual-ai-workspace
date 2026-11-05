import React, { useRef, useEffect, useState } from 'react';
import { 
  Compass, 
  Send, 
  Layers, 
  Sparkles, 
  History, 
  Plus, 
  Trash2, 
  ArrowRight, 
  Lightbulb, 
  Square,
  CheckCircle2,
  FileCheck2
} from 'lucide-react';
import { useWorkspaceStore } from '../../stores/workspaceStore';
import { MarkdownMessage } from '../chat/MarkdownMessage';
import { EnhancedModelSelector } from '../chat/EnhancedModelSelector';
import { ConversationHistoryDrawer } from '../chat/ConversationHistoryDrawer';
import { RecommendationModal } from '../chat/RecommendationModal';
import { AIProvider } from '../../types';
import { LLMClientService } from '../../services/llmClientService';
import { SharedContextManager } from '../../services/sharedContextManager';

export const ResearchAssistantPanel: React.FC = () => {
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
    clearResearchMessages,
    researchStatus,
    setResearchStatus,
    researchIsStreaming,
    setResearchIsStreaming,
    researchSessions,
    activeResearchSessionId,
    switchResearchSession,
    createResearchSession,
    deleteResearchSession,
    sharedContext,
    setIsContextInspectorOpen,
    sendRecommendationToCoder,
    setCoderInput,
    apiKeys,
    setIsSettingsOpen,
  } = useWorkspaceStore();

  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [recModalData, setRecModalData] = useState<{
    id: string;
    title: string;
    description: string;
  } | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [researchMessages, researchStatus, researchIsStreaming]);

  const handleSend = async () => {
    if (!researchInput.trim()) return;

    const userText = researchInput;
    setResearchInput('');

    // Add user message
    addResearchMessage({
      sender: 'user',
      content: userText,
      modelUsed: researchModel,
      providerUsed: researchProvider,
    });

    const apiKey = apiKeys[researchProvider];

    if (!apiKey || !apiKey.trim()) {
      addResearchMessage({
        sender: 'assistant',
        content: `### 🔑 API Key Required for ${researchProvider.toUpperCase()}\n\nYou haven't configured an API key for **${researchProvider.toUpperCase()}** yet.\n\nDual AI Workspace communicates directly with your provider accounts. Click **Settings** to add your key for \`${researchModel}\`.\n\n*Tip: You can use Claude on the left and GPT on the right by providing keys for both.*`,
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
Your role: Advise on architecture, examine code quality, suggest improvements, and analyze what the Coding Agent has built.
You have real-time access to the shared project context.

${contextBlock}

CRITICAL INSTRUCTIONS:
- You must distinguish between:
  1. What the user originally requested
  2. What the coding agent actually implemented
  3. What remains incomplete / pending
  4. What research recommendations were previously suggested
- If proposing an actionable code modification or improvement for the coding agent to implement, conclude your response with a recommendation block:
[RECOMMENDATION: <Clear Short Title>]
<Detailed implementation specification for the coding agent>
[/RECOMMENDATION]`;

    // History
    const historyMessages = researchMessages.slice(-6).map((m) => ({
      role: m.sender === 'user' ? ('user' as const) : ('assistant' as const),
      content: m.content,
    }));
    historyMessages.push({ role: 'user', content: userText });

    // Add placeholder assistant message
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
          // Parse potential recommendation block
          let recommendationPayload = undefined;
          const recMatch = fullText.match(/\[RECOMMENDATION:\s*(.*?)\]([\s\S]*?)\[\/RECOMMENDATION\]/);
          if (recMatch) {
            const title = recMatch[1].trim();
            const desc = recMatch[2].trim();
            recommendationPayload = {
              id: `rec-${Date.now()}`,
              title,
              description: desc,
              status: 'suggested' as const,
            };
          }

          updateLastResearchMessage(fullText, false);
          setResearchIsStreaming(false);
          setResearchStatus('idle');
        },
        onError: (err) => {
          if (err.name === 'AbortError') {
            updateLastResearchMessage(accumulatedText + '\n\n*(Research consultation stopped)*', false);
          } else {
            updateLastResearchMessage(`\n\n❌ **API Error (${researchProvider})**: ${err.message}`, false);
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

  const handleStopStream = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    setResearchIsStreaming(false);
    setResearchStatus('idle');
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const activeSession = researchSessions.find((s) => s.id === activeResearchSessionId);

  return (
    <div className="flex flex-col h-full bg-[#0d1117] relative overflow-hidden">
      {/* Panel Top Header: Mode & Controls */}
      <div className="p-2.5 border-b border-[#21262d] bg-[#161b22] flex items-center justify-between flex-shrink-0">
        <div className="flex items-center gap-2">
          {/* History Drawer Trigger */}
          <button
            onClick={() => setIsHistoryOpen(true)}
            className="p-1 hover:bg-[#21262d] text-[#8b949e] hover:text-white rounded border border-[#30363d] transition-colors"
            title="Conversation History (Sessions)"
          >
            <History className="w-3.5 h-3.5" />
          </button>

          <div className="w-6 h-6 rounded bg-purple-900/60 border border-purple-600/60 flex items-center justify-center">
            <Compass className="w-3.5 h-3.5 text-purple-400" />
          </div>

          <div>
            <div className="flex items-center gap-1.5">
              <h2 className="text-xs font-semibold text-white tracking-tight">
                Research Assistant
              </h2>
              <span className="text-[10px] px-1 py-0.2 rounded bg-purple-950 text-purple-300 font-mono border border-purple-800">
                ADVISORY
              </span>
            </div>
            <div className="flex items-center gap-1 text-[10px] text-[#8b949e] font-mono">
              <span className={`w-1.5 h-1.5 rounded-full ${
                researchStatus === 'idle' ? 'bg-emerald-500' : 'bg-purple-400 animate-pulse'
              }`} />
              <span>{researchStatus === 'idle' ? 'Ready' : 'Synthesizing...'}</span>
              {activeSession && (
                <>
                  <span>•</span>
                  <span className="truncate max-w-[100px] text-[#c9d1d9]">{activeSession.title}</span>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Enhanced Dynamic Model & Provider Selector */}
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => setIsContextInspectorOpen(true)}
            className="flex items-center gap-1 px-2 py-1 bg-[#0d1117] hover:bg-[#21262d] text-[#c9d1d9] hover:text-white border border-[#30363d] rounded text-xs transition-colors"
            title="Inspect shared project context received from Coding Agent"
          >
            <Layers className="w-3 h-3 text-indigo-400" />
            <span className="hidden sm:inline text-[11px]">Context</span>
          </button>

          <EnhancedModelSelector
            currentModelId={researchModel}
            currentProvider={researchProvider}
            onSelectModel={(modelId, provider) => {
              setResearchModel(modelId);
              setResearchProvider(provider);
            }}
            targetPanel="research_assistant"
          />

          <button
            onClick={createResearchSession}
            title="New Research Thread"
            className="p-1 hover:bg-[#21262d] rounded text-[#8b949e] hover:text-purple-400 transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Conversation History Area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {researchMessages.map((msg) => (
          <div
            key={msg.id}
            className={`flex flex-col ${
              msg.sender === 'user' ? 'items-end' : 'items-start'
            }`}
          >
            <div className="flex items-center gap-1.5 mb-1 px-1 text-[11px] font-mono text-[#8b949e]">
              {msg.sender === 'user' ? (
                <span>You</span>
              ) : (
                <>
                  <Compass className="w-3 h-3 text-purple-400" />
                  <span className="text-purple-400 font-medium">Research Assistant</span>
                  {msg.modelUsed && (
                    <span className="text-[10px] text-[#6e7681]">({msg.modelUsed})</span>
                  )}
                </>
              )}
            </div>

            <div
              className={`max-w-[94%] rounded-lg px-3.5 py-2.5 text-xs leading-relaxed ${
                msg.sender === 'user'
                  ? 'bg-purple-600 text-white font-sans rounded-tr-none shadow-sm whitespace-pre-wrap'
                  : 'bg-[#161b22] border border-[#30363d] text-[#c9d1d9] rounded-tl-none font-sans'
              }`}
            >
              {msg.sender === 'user' ? (
                msg.content
              ) : (
                <MarkdownMessage content={msg.content} isStreaming={msg.isStreaming} />
              )}

              {/* Actionable Recommendation Card with 1-Click Send to Coding Agent */}
              {msg.recommendationPayload && (
                <div className="mt-3 bg-[#0d1117] border border-purple-500/40 rounded-lg p-3 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1.5 text-purple-300 font-semibold text-xs">
                      <Lightbulb className="w-4 h-4 text-purple-400" />
                      {msg.recommendationPayload.title}
                    </span>
                    <span className="text-[10px] uppercase font-mono px-1.5 py-0.5 rounded bg-purple-950 text-purple-300 border border-purple-800">
                      Recommendation
                    </span>
                  </div>
                  <p className="text-[11px] text-[#8b949e] font-sans">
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
                      className="flex items-center gap-1.5 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white px-3 py-1 rounded text-xs font-medium transition-all shadow-sm group"
                    >
                      <span>Review & Send to Coding Agent</span>
                      <ArrowRight className="w-3 h-3 transition-transform group-hover:translate-x-0.5" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        ))}

        {researchStatus === 'thinking' && !researchIsStreaming && (
          <div className="flex items-center gap-2 p-2.5 bg-[#161b22] border border-purple-500/40 rounded-lg text-xs font-mono text-purple-300 animate-pulse">
            <Sparkles className="w-4 h-4 text-purple-400 animate-spin" />
            <span>Research Assistant analyzing project state and literature...</span>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Independent Bottom Message Input */}
      <div className="p-3 bg-[#161b22] border-t border-[#21262d] flex-shrink-0">
        <div className="relative rounded-lg border border-[#30363d] bg-[#0d1117] focus-within:border-purple-500 transition-colors">
          <textarea
            ref={textareaRef}
            rows={3}
            value={researchInput}
            onChange={(e) => setResearchInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ask research questions (e.g., 'Look at what the coding agent has built. What should we improve?')..."
            className="w-full bg-transparent p-2.5 text-xs text-[#e6edf3] placeholder-[#6e7681] resize-none focus:outline-none font-sans"
          />

          <div className="px-2.5 py-1.5 border-t border-[#21262d] flex items-center justify-between text-xs">
            <div className="flex items-center gap-2 text-[#8b949e] text-[11px] font-mono">
              <span className="flex items-center gap-1">
                <Layers className="w-3 h-3 text-indigo-400" /> Live Shared Context Synchronized
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              {researchIsStreaming ? (
                <button
                  onClick={handleStopStream}
                  className="flex items-center gap-1 bg-rose-600 hover:bg-rose-500 text-white px-2.5 py-1 rounded text-xs font-medium transition-colors"
                >
                  <Square className="w-3 h-3 fill-current" />
                  <span>Stop</span>
                </button>
              ) : (
                <button
                  onClick={handleSend}
                  disabled={!researchInput.trim() || researchStatus !== 'idle'}
                  className="flex items-center gap-1.5 bg-purple-600 hover:bg-purple-500 disabled:opacity-50 disabled:pointer-events-none text-white px-3 py-1 rounded text-xs font-medium transition-colors shadow-sm"
                >
                  <span>Consult</span>
                  <Send className="w-3 h-3" />
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* History Slide-out Drawer */}
      <ConversationHistoryDrawer
        isOpen={isHistoryOpen}
        onClose={() => setIsHistoryOpen(false)}
        panelType="research_assistant"
        sessions={researchSessions}
        activeSessionId={activeResearchSessionId}
        onSelectSession={switchResearchSession}
        onCreateSession={createResearchSession}
        onDeleteSession={deleteResearchSession}
      />
      {/* Recommendation Approval Modal */}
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
