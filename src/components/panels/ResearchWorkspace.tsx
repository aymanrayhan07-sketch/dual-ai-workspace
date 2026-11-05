import React, { useRef, useEffect, useState } from 'react';
import { 
  Menu, 
  Plus, 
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
  Sparkles,
  Share2,
  MoreHorizontal,
  Brain,
  Orbit
} from 'lucide-react';
import { useWorkspaceStore } from '../../stores/workspaceStore';
import { LLMClientService } from '../../services/llmClientService';
import { SharedContextManager } from '../../services/sharedContextManager';
import { EnhancedModelSelector } from '../chat/EnhancedModelSelector';
import { MarkdownMessage } from '../chat/MarkdownMessage';
import { RecommendationModal } from '../chat/RecommendationModal';
import { ResearchAssistantSidebar } from '../navigation/ResearchAssistantSidebar';

interface ResearchWorkspaceProps {
  onOpenAuth: () => void;
  onOpenSettings: () => void;
  onOpenContextInspector: () => void;
}

export const ResearchWorkspace: React.FC<ResearchWorkspaceProps> = ({
  onOpenAuth,
  onOpenSettings,
  onOpenContextInspector,
}) => {
  const {
    isRightSidebarOpen,
    setIsRightSidebarOpen,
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
  const [isDeepThinking, setIsDeepThinking] = useState(false);
  const [showScrollBottom, setShowScrollBottom] = useState(false);
  const [isMoreMenuOpen, setIsMoreMenuOpen] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  const activeSession = researchSessions.find(s => s.id === activeResearchSessionId) || researchSessions[0];

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [researchMessages, researchStatus, researchIsStreaming]);

  const handleScroll = () => {
    if (!scrollContainerRef.current) return;
    const { scrollTop, scrollHeight, clientHeight } = scrollContainerRef.current;
    const isUp = scrollHeight - scrollTop - clientHeight > 80;
    setShowScrollBottom(isUp);
  };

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
              status: 'suggested' as const,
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
    <div className="flex h-full w-full bg-[#0d1117] text-[#c9d1d9] overflow-hidden select-none font-sans relative">
      {/* 1. In-Panel Navigation Sidebar (Collapsible) */}
      <ResearchAssistantSidebar onOpenAuth={onOpenAuth} />

      {/* 2. Central Research Workspace Column */}
      <div className="flex-1 flex flex-col h-full overflow-hidden relative">
        {/* Workspace Sub-Header matching Image 7 */}
        <div className="h-11 px-3 bg-[#161b22] border-b border-[#30363d] flex items-center justify-between flex-shrink-0 select-none">
          {/* Left: Hamburger & Conversation Title */}
          <div className="flex items-center gap-2 truncate">
            <button
              onClick={() => setIsRightSidebarOpen(!isRightSidebarOpen)}
              className="p-1 hover:bg-[#21262d] rounded text-[#8b949e] hover:text-white transition-colors"
              title="Toggle Navigation Sidebar"
            >
              <Menu className="w-4 h-4" />
            </button>

            <span className="font-semibold text-white text-xs truncate max-w-[220px]">
              {activeSession ? activeSession.title : 'Research Assistant'}
            </span>
          </div>

          {/* Right: Upgrade, Share & More Menu */}
          <div className="flex items-center gap-1.5">
            <button
              onClick={onOpenAuth}
              className="flex items-center gap-1 px-2.5 py-1 bg-[#21262d] hover:bg-[#30363d] border border-[#30363d] rounded-full text-xs font-medium text-white transition-colors"
            >
              <Sparkles className="w-3 h-3 text-purple-400" />
              <span>Upgrade</span>
            </button>

            <button
              onClick={() => {
                navigator.clipboard.writeText(window.location.href);
                alert('Workspace link copied to clipboard!');
              }}
              className="p-1.5 hover:bg-[#21262d] rounded text-[#8b949e] hover:text-white transition-colors"
              title="Share Conversation"
            >
              <Share2 className="w-3.5 h-3.5" />
            </button>

            <div className="relative">
              <button
                onClick={() => setIsMoreMenuOpen(!isMoreMenuOpen)}
                className="p-1.5 hover:bg-[#21262d] rounded text-[#8b949e] hover:text-white transition-colors"
              >
                <MoreHorizontal className="w-3.5 h-3.5" />
              </button>

              {isMoreMenuOpen && (
                <>
                  <div className="fixed inset-0 z-30" onClick={() => setIsMoreMenuOpen(false)} />
                  <div className="absolute right-0 top-full mt-1 w-48 bg-[#161b22] border border-[#30363d] rounded-xl shadow-xl py-1 z-40 text-xs text-[#c9d1d9] space-y-0.5">
                    <button
                      onClick={() => { onOpenContextInspector(); setIsMoreMenuOpen(false); }}
                      className="w-full text-left px-3 py-1.5 hover:bg-[#21262d] flex items-center gap-2"
                    >
                      <Sparkles className="w-3.5 h-3.5 text-blue-400" />
                      <span>Inspect Shared Context</span>
                    </button>
                    <button
                      onClick={() => { onOpenSettings(); setIsMoreMenuOpen(false); }}
                      className="w-full text-left px-3 py-1.5 hover:bg-[#21262d] flex items-center gap-2"
                    >
                      <span>Settings</span>
                    </button>
                    <div className="border-t border-[#21262d] my-1" />
                    <button
                      onClick={() => { clearResearchMessages(); setIsMoreMenuOpen(false); }}
                      className="w-full text-left px-3 py-1.5 hover:bg-[#21262d] text-rose-400"
                    >
                      Clear Conversation
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Model Selector Bar */}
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

          <button
            onClick={handleQueryCodingAgent}
            className="text-[10px] text-purple-400 hover:text-purple-300 font-mono flex items-center gap-1"
          >
            <span>Query Shared Context</span>
            <ArrowRight className="w-3 h-3" />
          </button>
        </div>

        {/* Conversation Stream Area */}
        <div 
          ref={scrollContainerRef}
          onScroll={handleScroll}
          className="flex-1 overflow-y-auto p-4 space-y-4"
        >
          {researchMessages.map((msg) => (
            <div key={msg.id} className="space-y-2">
              {msg.sender === 'user' ? (
                /* User Message Card matching Image 7 */
                <div className="bg-[#161b22] border border-[#30363d] rounded-2xl p-4 text-xs text-white leading-relaxed font-sans shadow-md space-y-2">
                  <div className="flex items-center justify-between text-[11px] text-[#8b949e] border-b border-[#21262d] pb-1.5">
                    <span className="font-medium text-[#c9d1d9]">{activeSession?.title || 'User Prompt'}</span>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => handleCopy(msg.id, msg.content)}
                        className="hover:text-white"
                        title="Copy prompt"
                      >
                        {copiedId === msg.id ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                      </button>
                      <button
                        onClick={() => {
                          setEditingMessageId(msg.id);
                          setEditText(msg.content);
                        }}
                        className="hover:text-white"
                        title="Edit prompt"
                      >
                        <Pencil className="w-3 h-3" />
                      </button>
                    </div>
                  </div>

                  {editingMessageId === msg.id ? (
                    <div className="space-y-2 pt-1">
                      <textarea
                        value={editText}
                        onChange={(e) => setEditText(e.target.value)}
                        rows={3}
                        className="w-full bg-[#0d1117] border border-purple-500 rounded p-2 text-xs text-white focus:outline-none resize-none font-sans"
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
                          className="px-3 py-1 bg-purple-600 text-white font-semibold rounded hover:bg-purple-500"
                        >
                          Save &amp; Resubmit
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="whitespace-pre-wrap">{msg.content}</div>
                  )}
                </div>
              ) : (
                /* Assistant Response Message */
                <div className="bg-[#0d1117] border border-[#21262d] rounded-xl p-3.5 space-y-2.5 text-xs text-[#c9d1d9] leading-relaxed shadow-sm">
                  {/* Reasoning Chain Accordion */}
                  {(researchModel.includes('o3') || researchModel.includes('r1') || researchModel.includes('claude-3-7') || isDeepThinking) && (
                    <div className="bg-[#161b22] border border-[#30363d] rounded-lg overflow-hidden mb-2">
                      <button
                        onClick={() => setExpandedReasoningId(expandedReasoningId === msg.id ? null : msg.id)}
                        className="w-full px-3 py-1.5 flex items-center justify-between text-[11px] text-[#8b949e] hover:text-white transition-colors font-mono"
                      >
                        <span className="flex items-center gap-1.5">
                          <Brain className="w-3.5 h-3.5 text-purple-400" />
                          <span>Thought process &amp; architectural analysis</span>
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

                  {/* Actionable Recommendation Card */}
                  {msg.recommendationPayload && (
                    <div className="mt-3 bg-[#161b22] border border-purple-500/50 rounded-xl p-3.5 space-y-2 shadow-md">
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

        {/* Floating Scroll to Bottom Arrow Button matching Image 7 */}
        {showScrollBottom && (
          <div className="absolute bottom-20 inset-x-0 flex justify-center pointer-events-none z-20">
            <button
              onClick={() => messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })}
              className="w-8 h-8 rounded-full bg-[#161b22] hover:bg-[#21262d] border border-[#30363d] flex items-center justify-center text-white shadow-xl transition-transform hover:scale-110 pointer-events-auto"
              title="Scroll to bottom"
            >
              <ChevronDown className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* 3. Bottom Input Area matching Image 7 */}
        <div className="p-3 bg-[#161b22] border-t border-[#30363d] flex-shrink-0 relative">
          <div className="rounded-full border border-[#30363d] bg-[#0d1117] focus-within:border-purple-500 transition-colors px-3 py-2 flex items-center gap-2 shadow-lg">
            {/* Attachment + Button */}
            <button
              className="p-1 hover:bg-[#21262d] rounded-full text-[#8b949e] hover:text-white transition-colors"
              title="Attach File or Context"
            >
              <Plus className="w-4 h-4" />
            </button>

            {/* Input Textarea */}
            <textarea
              ref={textareaRef}
              rows={1}
              value={researchInput}
              onChange={(e) => setResearchInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleSend();
                }
              }}
              placeholder="Ask Research Assistant..."
              className="w-full bg-transparent text-xs text-white placeholder-[#8b949e] resize-none focus:outline-none font-sans py-1 max-h-28"
            />

            {/* Controls: Think button, Mic, Voice Waves, Send */}
            <div className="flex items-center gap-2 flex-shrink-0">
              {/* Think Button matching Images 2 & 7 */}
              <button
                onClick={() => setIsDeepThinking(!isDeepThinking)}
                className={`flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-medium transition-colors ${
                  isDeepThinking
                    ? 'bg-purple-600/30 text-purple-300 border border-purple-500/50'
                    : 'hover:bg-[#21262d] text-[#8b949e] hover:text-white'
                }`}
                title="Toggle Deep Reasoning Analysis"
              >
                <Orbit className="w-3.5 h-3.5 text-purple-400" />
                <span>Think</span>
              </button>

              <button
                className="p-1 hover:bg-[#21262d] rounded-full text-[#8b949e] hover:text-white transition-colors"
                title="Voice Input"
              >
                <Mic className="w-4 h-4" />
              </button>

              {researchIsStreaming ? (
                <button
                  onClick={() => abortControllerRef.current?.abort()}
                  className="w-7 h-7 rounded-full bg-rose-600 hover:bg-rose-500 text-white flex items-center justify-center transition-colors shadow-sm"
                  title="Stop Response"
                >
                  <Square className="w-3 h-3 fill-current" />
                </button>
              ) : researchInput.trim() ? (
                <button
                  onClick={() => handleSend()}
                  disabled={researchStatus !== 'idle'}
                  className="w-7 h-7 rounded-full bg-purple-600 hover:bg-purple-500 text-white flex items-center justify-center transition-colors shadow-sm"
                  title="Send Prompt"
                >
                  <Send className="w-3.5 h-3.5" />
                </button>
              ) : (
                /* Signature Voice Sound Wave Mode Button matching Images 2 & 7 */
                <button
                  onClick={() => {
                    alert('Voice conversation mode ready.');
                  }}
                  className="w-7 h-7 rounded-full bg-[#1b5cb8] hover:bg-[#2069ce] text-white flex items-center justify-center transition-colors shadow-sm"
                  title="Voice Mode"
                >
                  <div className="flex items-center gap-0.5">
                    <span className="w-0.5 h-2 bg-white rounded-full animate-pulse" />
                    <span className="w-0.5 h-3 bg-white rounded-full animate-pulse delay-75" />
                    <span className="w-0.5 h-2 bg-white rounded-full animate-pulse delay-150" />
                  </div>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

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
