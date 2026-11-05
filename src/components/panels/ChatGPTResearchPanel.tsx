import React, { useRef, useEffect, useState } from 'react';
import { 
  Plus, 
  Mic, 
  ArrowUp, 
  Copy, 
  Share2, 
  RotateCw, 
  Volume2, 
  ThumbsDown, 
  MoreHorizontal, 
  Pencil, 
  ChevronDown, 
  ChevronUp, 
  Square, 
  Lightbulb, 
  ArrowRight, 
  Check, 
  Brain, 
  Globe 
} from 'lucide-react';
import { useWorkspaceStore } from '../../stores/workspaceStore';
import { ChatGPTAttachmentsMenu } from '../chat/ChatGPTAttachmentsMenu';
import { RecommendationModal } from '../chat/RecommendationModal';
import { LLMClientService } from '../../services/llmClientService';
import { SharedContextManager } from '../../services/sharedContextManager';

interface ChatGPTResearchPanelProps {
  onOpenVoiceModal?: () => void;
}

export const ChatGPTResearchPanel: React.FC<ChatGPTResearchPanelProps> = ({
  onOpenVoiceModal,
}) => {
  const {
    researchProvider,
    researchModel,
    researchInput,
    setResearchInput,
    researchMessages,
    addResearchMessage,
    updateLastResearchMessage,
    researchStatus,
    setResearchStatus,
    researchIsStreaming,
    setResearchIsStreaming,
    sharedContext,
    sendRecommendationToCoder,
    setCoderInput,
    apiKeys,
  } = useWorkspaceStore();

  const [isAttachmentsOpen, setIsAttachmentsOpen] = useState(false);
  const [recModalData, setRecModalData] = useState<{
    id: string;
    title: string;
    description: string;
  } | null>(null);

  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [showScrollBottom, setShowScrollBottom] = useState(false);
  const [expandedReasoningId, setExpandedReasoningId] = useState<string | null>(null);
  const [editingMessageId, setEditingMessageId] = useState<string | null>(null);
  const [editText, setEditText] = useState('');

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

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

  const handleSpeak = (text: string) => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text.slice(0, 300));
      window.speechSynthesis.speak(utterance);
    }
  };

  const handleSend = async (overridePrompt?: string) => {
    const textToSend = (overridePrompt || researchInput).trim();
    if (!textToSend) return;

    setResearchInput('');
    setEditingMessageId(null);

    // 1. Add user message formatted in signature ChatGPT blue bubble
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
        content: `**API Key Required for ${researchProvider.toUpperCase()}**\n\nYou haven't connected your API key for **${researchProvider.toUpperCase()}** yet.\n\nDual AI Workspace communicates directly with your provider accounts. Please configure your key in Settings.`,
        modelUsed: researchModel,
        providerUsed: researchProvider,
      });
      return;
    }

    setResearchStatus('thinking');
    abortControllerRef.current = new AbortController();

    // Prepare system prompt with structured project context from SharedContextManager
    const contextBlock = SharedContextManager.generatePromptContextForResearch(sharedContext);
    const systemPrompt = `You are the ChatGPT AI Research Assistant in Dual AI Workspace.
Your role: Advise on architecture, examine code quality, answer programming questions, research solutions, and analyze what the Antigravity Coding Agent has built.
You have real-time access to the shared project context.

${contextBlock}

CRITICAL GUIDELINES:
- Always distinguish between:
  1. What the user originally requested
  2. What the coding agent actually implemented
  3. What remains incomplete / pending
  4. What research recommendations were previously suggested
- Maintain a helpful, conversational, and direct tone.
- If proposing an actionable code modification or improvement for Antigravity to implement, conclude your response with a recommendation block:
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
            updateLastResearchMessage(accumulatedText + '\n\n*(Response stopped)*', false);
          } else {
            updateLastResearchMessage(`\n\n❌ **ChatGPT API Error**: ${err.message}`, false);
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

  const handleActionSelect = (actionId: string) => {
    setIsAttachmentsOpen(false);
    if (actionId === 'query-context') {
      const summary = `Analyze current implementation status of ${sharedContext.projectName}:\n- Features completed: ${sharedContext.featuresImplemented.length}\n- Features pending: ${sharedContext.featuresPending.join(', ')}\nWhat should we improve next?`;
      setResearchInput(summary);
    } else if (actionId === 'deep-think') {
      setResearchInput('[Deep Reasoning] ');
    } else if (actionId === 'web-search') {
      setResearchInput('[Web Search] ');
    }
  };

  return (
    <div className="flex flex-col h-full bg-[#212121] text-[#ececec] relative overflow-hidden select-none font-sans">
      {/* Conversation Stream */}
      <div 
        ref={scrollContainerRef}
        onScroll={handleScroll}
        className="flex-1 overflow-y-auto px-6 py-4 space-y-6"
      >
        {researchMessages.map((msg) => (
          <div key={msg.id} className="space-y-2">
            {msg.sender === 'user' ? (
              /* User Message: Signature ChatGPT Blue Speech Bubble on the right (#2b5278) */
              <div className="flex flex-col items-end">
                {editingMessageId === msg.id ? (
                  <div className="w-full max-w-[85%] bg-[#2b5278] text-white p-3 rounded-2xl space-y-2">
                    <textarea
                      value={editText}
                      onChange={(e) => setEditText(e.target.value)}
                      rows={3}
                      className="w-full bg-[#1e3d5c] rounded p-2 text-xs text-white focus:outline-none resize-none font-sans"
                    />
                    <div className="flex items-center justify-end gap-2 text-xs">
                      <button
                        onClick={() => setEditingMessageId(null)}
                        className="px-2.5 py-1 bg-white/10 hover:bg-white/20 rounded-full"
                      >
                        Cancel
                      </button>
                      <button
                        onClick={() => handleSend(editText)}
                        className="px-3 py-1 bg-white text-black font-semibold rounded-full hover:bg-gray-200"
                      >
                        Save &amp; Submit
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="max-w-[85%] bg-[#2b5278] text-white px-5 py-3 rounded-3xl text-[13px] font-sans leading-relaxed shadow-sm">
                    {msg.content}
                  </div>
                )}

                {/* User Message Action Bar: Copy, Share, Edit */}
                <div className="flex items-center gap-2 mt-1 px-2 text-[#b4b4b4]">
                  <button
                    onClick={() => handleCopy(msg.id, msg.content)}
                    className="p-1 hover:text-white transition-colors"
                    title="Copy message"
                  >
                    {copiedId === msg.id ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  </button>
                  <button className="p-1 hover:text-white transition-colors" title="Share message">
                    <Share2 className="w-3.5 h-3.5" />
                  </button>
                  <button 
                    onClick={() => {
                      setEditingMessageId(msg.id);
                      setEditText(msg.content);
                    }}
                    className="p-1 hover:text-white transition-colors" 
                    title="Edit prompt"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ) : (
              /* Assistant Message: Clean Markdown with ChatGPT action icons */
              <div className="space-y-3 text-[13px] leading-relaxed text-[#ececec] max-w-[94%]">
                {/* Deep Reasoning Collapsible Accordion (for reasoning models) */}
                {(researchModel.includes('o3') || researchModel.includes('r1') || researchModel.includes('claude-3-7')) && (
                  <div className="bg-[#2a2a2a] border border-[#383838] rounded-xl overflow-hidden mb-2">
                    <button
                      onClick={() => setExpandedReasoningId(expandedReasoningId === msg.id ? null : msg.id)}
                      className="w-full px-3 py-2 flex items-center justify-between text-xs text-[#b4b4b4] hover:text-white transition-colors font-mono"
                    >
                      <span className="flex items-center gap-1.5">
                        <Brain className="w-3.5 h-3.5 text-purple-400" />
                        <span>Thought for 12 seconds</span>
                      </span>
                      {expandedReasoningId === msg.id ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                    </button>
                    {expandedReasoningId === msg.id && (
                      <div className="px-3 pb-3 text-[11px] text-[#9a9a9a] border-t border-[#343434] pt-2 space-y-1 font-mono">
                        <p>1. Ingested active project context from Antigravity memory.</p>
                        <p>2. Verified files touched and pending features.</p>
                        <p>3. Formulated step-by-step guidance without mutating files.</p>
                      </div>
                    )}
                  </div>
                )}

                <div className="whitespace-pre-wrap space-y-2">
                  {msg.content}
                </div>

                {/* Actionable Recommendation Card with 1-Click Send to Antigravity */}
                {msg.recommendationPayload && (
                  <div className="mt-3 bg-[#2f2f2f] border border-purple-500/50 rounded-2xl p-4 space-y-2 shadow-md">
                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-1.5 text-purple-300 font-semibold text-xs">
                        <Lightbulb className="w-4 h-4 text-purple-400" />
                        {msg.recommendationPayload.title}
                      </span>
                      <span className="text-[10px] uppercase font-mono px-2 py-0.5 rounded-full bg-purple-950 text-purple-300 border border-purple-800">
                        Recommendation
                      </span>
                    </div>
                    <p className="text-[11px] text-[#b4b4b4] leading-relaxed">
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
                        className="flex items-center gap-1.5 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white px-3.5 py-1.5 rounded-full text-xs font-medium transition-all shadow-sm group"
                      >
                        <span>Review &amp; Send to Antigravity</span>
                        <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
                      </button>
                    </div>
                  </div>
                )}

                {/* ChatGPT Message Action Bar: Copy, Share, Regenerate, Audio Read Aloud, Thumbs Down, More */}
                <div className="flex items-center gap-3 pt-1 text-[#b4b4b4]">
                  <button
                    onClick={() => handleCopy(msg.id, msg.content)}
                    className="p-1 hover:text-white transition-colors"
                    title="Copy response"
                  >
                    {copiedId === msg.id ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  </button>
                  <button className="p-1 hover:text-white transition-colors" title="Share response">
                    <Share2 className="w-3.5 h-3.5" />
                  </button>
                  <button 
                    onClick={() => handleSend(researchMessages.slice(-2)[0]?.content || '')}
                    className="p-1 hover:text-white transition-colors" 
                    title="Regenerate"
                  >
                    <RotateCw className="w-3.5 h-3.5" />
                  </button>
                  <button 
                    onClick={() => handleSpeak(msg.content)}
                    className="p-1 hover:text-white transition-colors" 
                    title="Read aloud"
                  >
                    <Volume2 className="w-3.5 h-3.5" />
                  </button>
                  <button className="p-1 hover:text-white transition-colors" title="Bad response">
                    <ThumbsDown className="w-3.5 h-3.5" />
                  </button>
                  <button className="p-1 hover:text-white transition-colors" title="More options">
                    <MoreHorizontal className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )}
          </div>
        ))}

        {researchStatus === 'thinking' && !researchIsStreaming && (
          <div className="flex items-center gap-2 p-3 bg-[#2f2f2f] rounded-2xl text-xs text-purple-300 animate-pulse w-fit">
            <Brain className="w-4 h-4 animate-spin text-purple-400" />
            <span>ChatGPT reasoning through architecture and shared context...</span>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Floating Scroll to Bottom Arrow Button matching screenshot */}
      {showScrollBottom && (
        <div className="absolute bottom-24 inset-x-0 flex justify-center pointer-events-none z-20">
          <button
            onClick={() => messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })}
            className="w-8 h-8 rounded-full bg-[#2f2f2f] hover:bg-[#383838] border border-[#424242] flex items-center justify-center text-white shadow-xl transition-transform hover:scale-110 pointer-events-auto"
            title="Scroll to bottom"
          >
            <ChevronDown className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* ChatGPT Bottom Input Container matching screenshot */}
      <div className="p-4 bg-[#212121] flex-shrink-0 relative">
        {/* Attachments & Capabilities Menu */}
        <ChatGPTAttachmentsMenu
          isOpen={isAttachmentsOpen}
          onClose={() => setIsAttachmentsOpen(false)}
          onSelectAction={handleActionSelect}
        />

        {/* Rounded Pill Input Box matching ChatGPT */}
        <div className="relative rounded-3xl border border-[#3f3f3f] bg-[#2f2f2f] focus-within:border-[#565656] transition-colors px-3 py-2 flex items-center gap-2 shadow-lg">
          {/* + Attachment Button */}
          <button
            onClick={() => setIsAttachmentsOpen(!isAttachmentsOpen)}
            className="w-8 h-8 rounded-full hover:bg-[#3d3d3d] flex items-center justify-center text-[#ececec] transition-colors flex-shrink-0"
            title="Attach or choose capability"
          >
            <Plus className="w-5 h-5" />
          </button>

          {/* Textarea */}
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
            placeholder="Ask anything"
            className="w-full bg-transparent text-[13px] text-white placeholder-[#8e8e8e] resize-none focus:outline-none font-sans py-1 max-h-32"
          />

          {/* Right Controls: Mic & Voice Waves Blue Button */}
          <div className="flex items-center gap-2 flex-shrink-0">
            <button
              className="w-8 h-8 rounded-full hover:bg-[#3d3d3d] flex items-center justify-center text-[#ececec] transition-colors"
              title="Dictate voice"
            >
              <Mic className="w-4 h-4" />
            </button>

            {researchIsStreaming ? (
              <button
                onClick={() => abortControllerRef.current?.abort()}
                className="w-8 h-8 rounded-full bg-rose-600 hover:bg-rose-500 text-white flex items-center justify-center transition-colors shadow-sm"
                title="Stop response"
              >
                <Square className="w-3.5 h-3.5 fill-current" />
              </button>
            ) : researchInput.trim() ? (
              <button
                onClick={() => handleSend()}
                disabled={researchStatus !== 'idle'}
                className="w-8 h-8 rounded-full bg-white text-black hover:bg-gray-200 flex items-center justify-center transition-colors shadow-sm"
                title="Send prompt"
              >
                <ArrowUp className="w-4 h-4" />
              </button>
            ) : (
              /* Signature ChatGPT Blue Voice Mode Button with Sound Wave Icon */
              <button
                onClick={onOpenVoiceModal}
                className="w-8 h-8 rounded-full bg-[#1b5cb8] hover:bg-[#2069ce] text-white flex items-center justify-center transition-colors shadow-sm cursor-pointer"
                title="Start ChatGPT Voice Mode"
              >
                <div className="flex items-center gap-0.5">
                  <span className="w-0.5 h-2 bg-white rounded-full animate-pulse" />
                  <span className="w-0.5 h-3.5 bg-white rounded-full animate-pulse delay-75" />
                  <span className="w-0.5 h-2 bg-white rounded-full animate-pulse delay-150" />
                </div>
              </button>
            )}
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
