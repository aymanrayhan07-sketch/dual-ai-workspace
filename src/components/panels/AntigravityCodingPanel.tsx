import React, { useRef, useEffect, useState } from 'react';
import { 
  Plus, 
  Mic, 
  ArrowRight, 
  Copy, 
  ThumbsUp, 
  ThumbsDown, 
  Terminal, 
  FileCode, 
  ExternalLink, 
  Lightbulb, 
  ChevronUp, 
  Check, 
  AlertTriangle, 
  CheckCircle2, 
  Cpu, 
  Square,
  Sparkles,
  RotateCw
} from 'lucide-react';
import { useWorkspaceStore } from '../../stores/workspaceStore';
import { AntigravityMentionsPopover } from '../chat/AntigravityMentionsPopover';
import { PermissionGateModal } from '../chat/PermissionGateModal';
import { LLMClientService } from '../../services/llmClientService';
import { DualAgentRuntime, PendingToolApproval } from '../../services/dualAgentRuntime';
import { ToolCallItem } from '../../types';

export const AntigravityCodingPanel: React.FC = () => {
  const {
    coderProvider,
    setCoderProvider,
    coderModel,
    setCoderModel,
    coderInput,
    setCoderInput,
    coderMessages,
    addCoderMessage,
    updateLastCoderMessage,
    coderStatus,
    setCoderStatus,
    coderIsStreaming,
    setCoderIsStreaming,
    activeProjectPath,
    updateSharedContext,
    sharedContext,
    apiKeys,
    models,
  } = useWorkspaceStore();

  const [popoverState, setPopoverState] = useState<{
    type: 'mention' | 'slash';
    filter: string;
  } | null>(null);

  const [isModelDropupOpen, setIsModelDropupOpen] = useState(false);
  const [pendingApproval, setPendingApproval] = useState<PendingToolApproval | null>(null);
  const [copiedIndex, setCopiedIndex] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [coderMessages, coderStatus, coderIsStreaming]);

  // Handle mentions & slash commands detection
  const handleInputChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const val = e.target.value;
    setCoderInput(val);

    const cursorPos = e.target.selectionStart;
    const textBeforeCursor = val.slice(0, cursorPos);
    const lastWord = textBeforeCursor.split(/\s/).pop() || '';

    if (lastWord.startsWith('@')) {
      setPopoverState({ type: 'mention', filter: lastWord.slice(1) });
    } else if (lastWord.startsWith('/')) {
      setPopoverState({ type: 'slash', filter: lastWord.slice(1) });
    } else {
      setPopoverState(null);
    }
  };

  const handleSelectMention = (replacement: string) => {
    if (!textareaRef.current) return;
    const cursorPos = textareaRef.current.selectionStart;
    const textBefore = coderInput.slice(0, cursorPos);
    const textAfter = coderInput.slice(cursorPos);
    const lastWordMatch = textBefore.match(/[@/][^@/\s]*$/);

    if (lastWordMatch) {
      const startIdx = textBefore.length - lastWordMatch[0].length;
      const newText = textBefore.slice(0, startIdx) + replacement + ' ' + textAfter;
      setCoderInput(newText);
    }
    setPopoverState(null);
    textareaRef.current.focus();
  };

  const handleCopy = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedIndex(id);
    setTimeout(() => setCopiedIndex(null), 1500);
  };

  const handleSend = async () => {
    if (!coderInput.trim()) return;

    const userText = coderInput;
    setCoderInput('');
    setPopoverState(null);

    // 1. Add user message formatted in signature Antigravity rounded dark bubble
    addCoderMessage({
      sender: 'user',
      content: userText,
      modelUsed: coderModel,
      providerUsed: coderProvider,
    });

    // 2. Record original request in Shared Context
    updateSharedContext({
      userOriginalRequests: [
        ...sharedContext.userOriginalRequests,
        {
          id: `req-${Date.now()}`,
          request: userText,
          timestamp: Date.now(),
          status: 'pending',
        },
      ],
    });

    const apiKey = apiKeys[coderProvider];

    if (!apiKey || !apiKey.trim()) {
      addCoderMessage({
        sender: 'assistant',
        content: `**API Key Required for ${coderProvider.toUpperCase()}**\n\nYou haven't connected your API key for **${coderProvider.toUpperCase()}** yet.\n\nDual AI Workspace uses BYOK to communicate directly with your AI provider. Click **Settings** (or the ⋮ menu in the header) to enter your API key for \`${coderModel}\`.`,
        modelUsed: coderModel,
        providerUsed: coderProvider,
      });
      return;
    }

    setCoderStatus('planning');
    abortControllerRef.current = new AbortController();

    const systemPrompt = DualAgentRuntime.getAgentSystemPrompt({
      projectName: sharedContext.projectName,
      rootPath: activeProjectPath,
      techStack: sharedContext.techStack,
    });

    const historyMessages = coderMessages.slice(-6).map((m) => ({
      role: m.sender === 'user' ? ('user' as const) : ('assistant' as const),
      content: m.content,
    }));
    historyMessages.push({ role: 'user', content: userText });

    addCoderMessage({
      sender: 'assistant',
      content: '',
      modelUsed: coderModel,
      providerUsed: coderProvider,
      isStreaming: true,
    });

    setCoderIsStreaming(true);
    let accumulatedText = '';

    try {
      await LLMClientService.streamCompletion({
        provider: coderProvider,
        model: coderModel,
        apiKey: apiKey.trim(),
        systemPrompt,
        messages: historyMessages,
        signal: abortControllerRef.current.signal,
        onChunk: (chunk) => {
          accumulatedText += chunk;
          updateLastCoderMessage(accumulatedText, true);

          if (accumulatedText.includes('<read_file')) {
            setCoderStatus('reading_files');
          } else if (accumulatedText.includes('<write_file') || accumulatedText.includes('<replace_in_file')) {
            setCoderStatus('writing_code');
          } else if (accumulatedText.includes('<execute_command')) {
            setCoderStatus('executing_command');
          }
        },
        onComplete: async (fullText) => {
          const parsedTools = DualAgentRuntime.parseToolCalls(fullText);

          if (parsedTools.length > 0) {
            setCoderStatus('writing_code');

            for (const tool of parsedTools) {
              const toolResult = await DualAgentRuntime.executeTool(
                tool,
                activeProjectPath,
                async (approval) => {
                  return new Promise<boolean>((resolve) => {
                    setPendingApproval({
                      ...approval,
                      resolve: (approved) => {
                        setPendingApproval(null);
                        resolve(approved);
                      },
                    });
                  });
                }
              );

              if (tool.name === 'write_file' || tool.name === 'replace_in_file') {
                updateSharedContext({
                  filesTouched: [
                    ...sharedContext.filesTouched,
                    {
                      path: tool.parameters.path,
                      changeType: tool.name === 'write_file' ? 'created' : 'modified',
                      timestamp: Date.now(),
                      summary: `Antigravity updated ${tool.parameters.path}`,
                    },
                  ],
                });
              }
            }
          }

          updateLastCoderMessage(fullText, false);
          setCoderIsStreaming(false);
          setCoderStatus('idle');

          updateSharedContext({
            currentExecutionStatus: 'idle',
            lastActionSummary: `Completed task: "${userText.slice(0, 50)}"`,
            featuresImplemented: [
              ...sharedContext.featuresImplemented,
              userText.slice(0, 45),
            ],
          });
        },
        onError: (err) => {
          if (err.name === 'AbortError') {
            updateLastCoderMessage(accumulatedText + '\n\n*(Operation cancelled)*', false);
          } else {
            updateLastCoderMessage(`\n\n❌ **API Error (${coderProvider})**: ${err.message}`, false);
          }
          setCoderIsStreaming(false);
          setCoderStatus('idle');
        },
      });
    } catch {
      setCoderIsStreaming(false);
      setCoderStatus('idle');
    }
  };

  const activeModelObj = models.find((m) => m.id === coderModel) || {
    id: coderModel,
    name: 'Gemini 3.8 Flash High',
  };

  return (
    <div className="flex flex-col h-full bg-[#131314] text-[#e3e3e3] relative overflow-hidden select-none font-sans">
      {/* Conversation Stream */}
      <div className="flex-1 overflow-y-auto px-6 py-4 space-y-5">
        {coderMessages.map((msg) => (
          <div key={msg.id} className="space-y-3">
            {msg.sender === 'user' ? (
              /* User Message: Dark rounded pill container matching screenshot */
              <div className="w-fit max-w-[85%] bg-[#1e1f20] border border-[#2e3134] rounded-2xl px-4 py-2.5 text-[13px] text-white font-sans leading-relaxed shadow-sm">
                {msg.content}
              </div>
            ) : (
              /* Assistant Message: Clean Antigravity links, cards, and icons */
              <div className="space-y-3 text-[13px] leading-relaxed text-[#c4c7c5]">
                {/* Parse Markdown & Links */}
                <div className="space-y-2">
                  {msg.content.split('\n\n').map((paragraph, pIdx) => {
                    // Check if paragraph is Quick Start Tips Card
                    if (paragraph.includes('Quick Start Tips') || paragraph.includes('💡')) {
                      return (
                        <div
                          key={pIdx}
                          className="bg-[#1e1f20] border border-[#3c4043] rounded-xl p-4 space-y-2.5 text-xs text-[#e3e3e3] shadow-md my-2"
                        >
                          <div className="font-semibold text-white flex items-center gap-1.5 text-xs">
                            <Lightbulb className="w-4 h-4 text-amber-400" />
                            <span>Quick Start Tips</span>
                          </div>
                          <div className="space-y-2 text-[12px] text-[#c4c7c5] leading-relaxed">
                            {paragraph.replace(/.*Quick Start Tips.*/, '').split('\n').filter(Boolean).map((line, lIdx) => (
                              <div key={lIdx} className="flex items-start gap-2">
                                <span className="font-mono text-blue-400 font-semibold">{lIdx + 1}.</span>
                                <div>
                                  {line.replace(/^\d+\.\s*/, '').split(/(https?:\/\/[^\s]+)/g).map((chunk, cIdx) => {
                                    if (chunk.match(/^https?:\/\//)) {
                                      return (
                                        <a
                                          key={cIdx}
                                          href={chunk}
                                          target="_blank"
                                          rel="noreferrer"
                                          className="text-blue-400 hover:text-blue-300 underline inline-flex items-center gap-0.5 mx-1 font-mono text-[11px]"
                                        >
                                          <span>{chunk}</span>
                                          <ExternalLink className="w-3 h-3 inline" />
                                        </a>
                                      );
                                    }
                                    return <span key={cIdx}>{chunk}</span>;
                                  })}
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      );
                    }

                    // Bullet points and links matching screenshot
                    return (
                      <div key={pIdx} className="space-y-1">
                        {paragraph.split('\n').map((line, lIdx) => {
                          const urlMatch = line.match(/(https?:\/\/[^\s]+)/g);
                          if (urlMatch) {
                            const url = urlMatch[0];
                            const label = line.replace(/(https?:\/\/[^\s]+)/g, '').replace(/^[•\-\*]\s*/, '').trim();
                            return (
                              <div key={lIdx} className="flex items-baseline gap-2 my-1 text-[13px]">
                                <span className="text-[#8e918f]">•</span>
                                <span className="text-[#e3e3e3]">{label}</span>
                                <a
                                  href={url}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="text-blue-400 hover:text-blue-300 underline inline-flex items-center gap-1 font-mono text-[11px]"
                                >
                                  <span>{url}</span>
                                  <ExternalLink className="w-3 h-3" />
                                </a>
                              </div>
                            );
                          }
                          return <p key={lIdx} className="my-0.5 text-[#e3e3e3]">{line}</p>;
                        })}
                      </div>
                    );
                  })}
                </div>

                {/* Tool Invocations */}
                {msg.toolCalls && msg.toolCalls.length > 0 && (
                  <div className="space-y-2 border-t border-[#2e3134] pt-2">
                    {msg.toolCalls.map((tc) => (
                      <div
                        key={tc.id}
                        className="bg-[#1e1f20] border border-[#3c4043] rounded-lg p-2.5 font-mono text-[11px]"
                      >
                        <div className="flex items-center justify-between text-[#9aa0a6]">
                          <span className="text-blue-400 font-semibold">{tc.name}</span>
                          <span className="text-emerald-400 text-[10px] flex items-center gap-1">
                            <CheckCircle2 className="w-3 h-3" /> completed
                          </span>
                        </div>
                        <div className="text-[10px] text-[#8e918f] mt-1 break-all">
                          {JSON.stringify(tc.parameters)}
                        </div>
                        {tc.output && (
                          <div className="mt-1 p-1 bg-[#131314] rounded text-emerald-300 text-[10px]">
                            {tc.output}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                {/* Antigravity Message Action Icons: Copy, Thumbs Up, Thumbs Down */}
                <div className="flex items-center gap-3 pt-1 text-[#8e918f]">
                  <button
                    onClick={() => handleCopy(msg.id, msg.content)}
                    className="p-1 hover:text-white transition-colors"
                    title="Copy response"
                  >
                    {copiedIndex === msg.id ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  </button>
                  <button className="p-1 hover:text-white transition-colors" title="Good response">
                    <ThumbsUp className="w-3.5 h-3.5" />
                  </button>
                  <button className="p-1 hover:text-white transition-colors" title="Bad response">
                    <ThumbsDown className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )}
          </div>
        ))}

        {coderStatus !== 'idle' && !coderIsStreaming && (
          <div className="flex items-center gap-2 p-3 bg-[#1e1f20] border border-blue-500/40 rounded-xl text-xs font-mono text-blue-300 animate-pulse">
            <Cpu className="w-4 h-4 animate-spin text-blue-400" />
            <span>Antigravity working: {coderStatus.replace('_', ' ')}...</span>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Antigravity Bottom Input Container */}
      <div className="p-4 bg-[#131314] flex-shrink-0 relative">
        {/* Floating Mentions / Slash Commands Popover */}
        {popoverState && (
          <AntigravityMentionsPopover
            type={popoverState.type}
            filter={popoverState.filter}
            onSelect={handleSelectMention}
            onClose={() => setPopoverState(null)}
          />
        )}

        {/* Rounded Input Box matching screenshot */}
        <div className="relative rounded-2xl border border-[#3c4043] bg-[#1e1f20] focus-within:border-[#8ab4f8] transition-colors p-3 shadow-lg">
          <textarea
            ref={textareaRef}
            rows={2}
            value={coderInput}
            onChange={handleInputChange}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey && !popoverState) {
                e.preventDefault();
                handleSend();
              }
            }}
            placeholder="Ask anything, @ to mention, / for actions"
            className="w-full bg-transparent text-[13px] text-white placeholder-[#8e918f] resize-none focus:outline-none font-sans"
          />

          {/* Bottom Controls Row inside input box */}
          <div className="flex items-center justify-between pt-1">
            <div className="flex items-center gap-2">
              {/* + Attachment button */}
              <button
                className="w-6 h-6 rounded-full hover:bg-[#282a2d] flex items-center justify-center text-[#c4c7c5] hover:text-white transition-colors"
                title="Attach files or context"
              >
                <Plus className="w-4 h-4" />
              </button>

              {/* Model Dropup Pill: "Gemini 3.8 Flash High ^" */}
              <div className="relative">
                <button
                  onClick={() => setIsModelDropupOpen(!isModelDropupOpen)}
                  className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#282a2d] hover:bg-[#34373a] text-xs font-medium text-white transition-colors border border-[#3c4043]/60"
                >
                  <span className="truncate max-w-[140px]">{activeModelObj.name}</span>
                  <ChevronUp className="w-3.5 h-3.5 text-[#c4c7c5]" />
                </button>

                {/* Model Dropup Menu */}
                {isModelDropupOpen && (
                  <>
                    <div className="fixed inset-0 z-40" onClick={() => setIsModelDropupOpen(false)} />
                    <div className="absolute bottom-full left-0 mb-2 w-72 bg-[#1e1f20] border border-[#3c4043] rounded-xl shadow-2xl overflow-hidden z-50 p-1.5 space-y-1">
                      <div className="px-2.5 py-1 text-[10px] font-mono uppercase text-[#8e918f]">
                        Select Antigravity Model
                      </div>
                      {models.slice(0, 6).map((m) => (
                        <button
                          key={m.id}
                          onClick={() => {
                            setCoderModel(m.id);
                            setCoderProvider(m.provider);
                            setIsModelDropupOpen(false);
                          }}
                          className={`w-full flex items-center justify-between p-2 rounded-lg text-left text-xs transition-colors ${
                            m.id === coderModel ? 'bg-[#282a2d] text-white font-medium' : 'hover:bg-[#282a2d] text-[#c4c7c5]'
                          }`}
                        >
                          <div className="truncate">
                            <div className="text-xs text-white truncate">{m.name}</div>
                            <div className="text-[10px] text-[#8e918f] uppercase font-mono">{m.provider}</div>
                          </div>
                          {m.id === coderModel && <Check className="w-3.5 h-3.5 text-blue-400" />}
                        </button>
                      ))}
                    </div>
                  </>
                )}
              </div>
            </div>

            {/* Right: Mic & Circular Arrow Right Button */}
            <div className="flex items-center gap-2">
              <button
                className="w-7 h-7 rounded-full hover:bg-[#282a2d] flex items-center justify-center text-[#c4c7c5] hover:text-white transition-colors"
                title="Voice input"
              >
                <Mic className="w-4 h-4" />
              </button>

              {coderIsStreaming ? (
                <button
                  onClick={() => abortControllerRef.current?.abort()}
                  className="w-7 h-7 rounded-full bg-rose-600 hover:bg-rose-500 text-white flex items-center justify-center transition-colors shadow-sm"
                  title="Stop generation"
                >
                  <Square className="w-3 h-3 fill-current" />
                </button>
              ) : (
                <button
                  onClick={handleSend}
                  disabled={!coderInput.trim() || coderStatus !== 'idle'}
                  className={`w-7 h-7 rounded-full flex items-center justify-center transition-colors shadow-sm ${
                    coderInput.trim() && coderStatus === 'idle'
                      ? 'bg-white text-black hover:bg-gray-200 cursor-pointer'
                      : 'bg-[#282a2d] text-[#5f6368] cursor-default'
                  }`}
                  title="Send to Antigravity"
                >
                  <ArrowRight className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Permission Gate Modal */}
      <PermissionGateModal
        pendingApproval={pendingApproval}
        onApprove={() => pendingApproval?.resolve(true)}
        onReject={() => pendingApproval?.resolve(false)}
      />
    </div>
  );
};
