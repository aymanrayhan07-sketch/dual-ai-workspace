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
  Orbit,
  FileText,
  Image,
  FolderTree,
  ShieldCheck,
  Cpu,
  Zap,
  X,
  Activity,
  Eye
} from 'lucide-react';
import { useWorkspaceStore } from '../../stores/workspaceStore';
import { LLMClientService } from '../../services/llmClientService';
import { SharedContextManager } from '../../services/sharedContextManager';
import { SharedContextEngine } from '../../services/sharedContextEngine';
import { MockResearchResponder } from '../../services/mockResearchResponder';
import { EnhancedModelSelector } from '../chat/EnhancedModelSelector';
import { MarkdownMessage } from '../chat/MarkdownMessage';
import { RecommendationModal } from '../chat/RecommendationModal';
import { ResearchAssistantSidebar } from '../navigation/ResearchAssistantSidebar';

interface ResearchWorkspaceProps {
  onOpenAuth: () => void;
  onOpenSettings: () => void;
  onOpenContextInspector: () => void;
}

function extractRecommendationBlock(text: string): { title: string; description: string } | null {
  if (!text) return null;
  const match = /\[RECOMMENDATION:\s*([\s\S]*?)\]([\s\S]*?)\[\/RECOMMENDATION\]/i.exec(text);
  if (match) {
    return {
      title: match[1].trim(),
      description: match[2].trim(),
    };
  }
  return null;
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
    createResearchSession,
    sharedContext,
    updateSharedContext,
    workspaceMode,
    sendRecommendationToCoder,
    setCoderInput,
    hasApiKey,
    models,
    isMockMode,
    setIsDiagnosticsOpen,
    updateDiagnostics,
    diagnostics,
  } = useWorkspaceStore();

  const [recModalData, setRecModalData] = useState<{
    id: string;
    title: string;
    description: string;
  } | null>(null);

  interface AttachedItem {
    id: string;
    name: string;
    size: string;
    type: 'file' | 'image';
    content?: string;
    previewUrl?: string;
  }

  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [expandedReasoningId, setExpandedReasoningId] = useState<string | null>(null);
  const [editingMessageId, setEditingMessageId] = useState<string | null>(null);
  const [editText, setEditText] = useState('');
  const [isDeepThinking, setIsDeepThinking] = useState(false);
  const [showScrollBottom, setShowScrollBottom] = useState(false);
  const [isMoreMenuOpen, setIsMoreMenuOpen] = useState(false);
  const [isAttachmentMenuOpen, setIsAttachmentMenuOpen] = useState(false);
  const [webSearchEnabled, setWebSearchEnabled] = useState(false);
  const [attachedFiles, setAttachedFiles] = useState<AttachedItem[]>([]);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);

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

  const formatFileSize = (bytes: number): string => {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1048576) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / 1048576).toFixed(1) + ' MB';
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    const file = files[0];
    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      setAttachedFiles(prev => [
        ...prev,
        {
          id: 'file-' + Date.now(),
          name: file.name,
          size: formatFileSize(file.size),
          type: 'file',
          content: content.slice(0, 10000),
        }
      ]);
    };
    reader.readAsText(file);
    e.target.value = '';
    setIsAttachmentMenuOpen(false);
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    const file = files[0];
    const reader = new FileReader();
    reader.onload = (event) => {
      const previewUrl = event.target?.result as string;
      setAttachedFiles(prev => [
        ...prev,
        {
          id: 'img-' + Date.now(),
          name: file.name,
          size: formatFileSize(file.size),
          type: 'image',
          previewUrl,
        }
      ]);
    };
    reader.readAsDataURL(file);
    e.target.value = '';
    setIsAttachmentMenuOpen(false);
  };

  const removeAttachment = (id: string) => {
    setAttachedFiles(prev => prev.filter(item => item.id !== id));
  };

  const handleInjectSharedContext = () => {
    const contextSnippet = `@shared-context: Inspecting project "${sharedContext.projectName}"\n- Tech Stack: ${sharedContext.techStack.join(', ')}\n- Implemented: ${sharedContext.featuresImplemented.join(', ') || 'Initial workspace setup'}\n- Recent Files: ${sharedContext.filesTouched.map(f => f.path).join(', ') || 'package.json, src/App.tsx'}\nWhat recommendations or optimizations should we prioritize?`;
    setResearchInput(researchInput ? `${researchInput}\n\n${contextSnippet}` : contextSnippet);
    setIsAttachmentMenuOpen(false);
  };

  const handleApplyTemplate = (prompt: string) => {
    setResearchInput(prompt);
    setIsAttachmentMenuOpen(false);
  };

  const handleSend = async (overridePrompt?: string, isExplicitAnalyze = false) => {
    let textToSend = (overridePrompt || researchInput).trim();
    if (!textToSend && attachedFiles.length === 0) return;

    // Check if query is asking about the project or coding agent
    const isProjectOrAgentQuery = isExplicitAnalyze ||
      /\b(coding agent|agent|project|codebase|files touched|build error|implementation|what did the agent|shared context|what was built)\b/i.test(textToSend);

    if (webSearchEnabled) {
      textToSend = `[Web Search Active]\n${textToSend}`;
    }

    if (attachedFiles.length > 0) {
      const attachmentSummaries = attachedFiles.map(f => {
        if (f.type === 'image') {
          return `\n\n[Attached Screenshot/Image: ${f.name} (${f.size})]`;
        }
        return `\n\n[Attached File: ${f.name} (${f.size})]\n\`\`\`\n${f.content || ''}\n\`\`\``;
      }).join('');
      textToSend += attachmentSummaries;
    }

    setResearchInput('');
    setAttachedFiles([]);
    setEditingMessageId(null);

    addResearchMessage({
      sender: 'user',
      content: textToSend,
      modelUsed: researchModel,
      providerUsed: researchProvider,
    });

    // Construct the structured context payload only if relevant to project/agent
    const payload = isProjectOrAgentQuery
      ? SharedContextEngine.constructContextPayload(sharedContext, isMockMode)
      : '';
    const tokenEstimate = payload ? SharedContextEngine.estimateTokenCount(payload) : 0;

    updateDiagnostics({
      contextTransferStatus: isProjectOrAgentQuery ? 'transferring' : 'idle',
      researchResponseStatus: 'waiting',
      lastPayloadTransferred: payload || (isProjectOrAgentQuery ? null : '(General query - project context not attached)'),
      lastPayloadMetadata: {
        tokenCountEstimate: tokenEstimate,
        filesCount: isProjectOrAgentQuery ? sharedContext.filesTouched.length : 0,
        errorsCount: isProjectOrAgentQuery ? sharedContext.errorsEncountered.length : 0,
        timestamp: Date.now(),
      },
    });

    // MOCK MODE: Generate simulated response based on the actual payload (Scripted Demo Mode)
    if (isMockMode) {
      setResearchStatus('thinking');
      updateDiagnostics({
        contextTransferStatus: 'success',
        researchResponseStatus: 'streaming',
      });

      addResearchMessage({
        sender: 'assistant',
        content: '',
        modelUsed: `${researchModel} (Scripted Demo Mode)`,
        providerUsed: researchProvider,
        isStreaming: true,
      });
      setResearchIsStreaming(true);

      const responseText = MockResearchResponder.generateResponse(textToSend, sharedContext);
      const words = responseText.split(' ');
      let accumulatedText = '';

      for (let i = 0; i < words.length; i++) {
        accumulatedText += (i > 0 ? ' ' : '') + words[i];
        updateLastResearchMessage(accumulatedText, true);
        await new Promise((r) => setTimeout(r, 18));
      }

      const recParsed = extractRecommendationBlock(accumulatedText);
      let recPayload: { id: string; title: string; description: string; status: 'suggested' } | undefined;
      if (recParsed) {
        const recId = `rec-${Date.now()}`;
        recPayload = {
          id: recId,
          title: recParsed.title,
          description: recParsed.description,
          status: 'suggested',
        };
        updateSharedContext({
          recommendationsFromResearch: [
            ...sharedContext.recommendationsFromResearch,
            {
              id: recId,
              recommendation: recParsed.title,
              rationale: recParsed.description,
              status: 'suggested',
              timestamp: Date.now(),
            },
          ],
        });
      }

      updateLastResearchMessage(accumulatedText, false, recPayload);
      setResearchIsStreaming(false);
      setResearchStatus('idle');

      updateDiagnostics({
        contextTransferStatus: 'success',
        researchResponseStatus: 'completed',
      });
      return;
    }

    // REAL MODE (Full Integration / LLM Execution)
    if (!hasApiKey(researchProvider)) {
      addResearchMessage({
        sender: 'assistant',
        content: `❌ **API Key Required for ${researchProvider.toUpperCase()}**\n\nNo API key is configured for **${researchProvider.toUpperCase()}** in OS safeStorage. Please configure your key in **Settings** (top-right gear icon) or switch to **Mock Mode** using the top title bar.`,
        modelUsed: researchModel,
        providerUsed: researchProvider,
      });
      updateDiagnostics({
        contextTransferStatus: 'failed',
        researchResponseStatus: 'failed',
      });
      return;
    }

    setResearchStatus('thinking');
    abortControllerRef.current = new AbortController();

    // General-purpose AI Assistant prompt; attach project background context ONLY when asked about the project/agent
    const systemPrompt = isProjectOrAgentQuery
      ? `You are a helpful, versatile, and highly capable general-purpose AI Assistant in Dual AI Workspace.
You assist with any topic: general knowledge, software engineering, writing, analysis, research, and technical discussions.
Maintain a natural, direct, concise, and helpful conversational tone. Respond in clear markdown format.

[PROJECT BACKGROUND CONTEXT]
The user is working in an active development workspace. Use this background context if relevant to the question:
${SharedContextEngine.constructContextPayload(sharedContext, false)}
[/PROJECT BACKGROUND CONTEXT]

If formulating a concrete, actionable task for the Coding Agent to implement in this project, conclude your response with a recommendation block:
[RECOMMENDATION: <Clear Short Title>]
<Detailed implementation specification for the coding agent>
[/RECOMMENDATION]`
      : `You are a helpful, versatile, and highly capable general-purpose AI Assistant in Dual AI Workspace.
You assist with any topic: general knowledge, software engineering, writing, analysis, research, and problem-solving.
Maintain a natural, direct, concise, and helpful conversational tone. Respond in clear markdown format.

When answering programming or technical questions, provide accurate, modern, production-ready code examples and explanations.`;

    // Transmit full multi-turn conversation history for contextual reasoning
    const historyMessages = researchMessages
      .filter((m) => m.content && m.content.trim().length > 0 && !m.isStreaming)
      .map((m) => ({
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
        systemPrompt,
        messages: historyMessages,
        signal: abortControllerRef.current.signal,
        onChunk: (chunk) => {
          accumulatedText += chunk;
          updateLastResearchMessage(accumulatedText, true);
        },
        onComplete: (fullText) => {
          const recParsed = extractRecommendationBlock(fullText);
          let recPayload: { id: string; title: string; description: string; status: 'suggested' } | undefined;
          if (recParsed) {
            const recId = `rec-${Date.now()}`;
            recPayload = {
              id: recId,
              title: recParsed.title,
              description: recParsed.description,
              status: 'suggested',
            };
            updateSharedContext({
              recommendationsFromResearch: [
                ...sharedContext.recommendationsFromResearch,
                {
                  id: recId,
                  recommendation: recParsed.title,
                  rationale: recParsed.description,
                  status: 'suggested',
                  timestamp: Date.now(),
                },
              ],
            });
          }

          updateLastResearchMessage(fullText, false, recPayload);
          setResearchIsStreaming(false);
          setResearchStatus('idle');
          updateDiagnostics({
            contextTransferStatus: 'success',
            researchResponseStatus: 'completed',
          });
        },
        onError: (err) => {
          if (err.name === 'AbortError') {
            updateLastResearchMessage(accumulatedText + '\n\n*(Research assistant stopped by user)*', false);
          } else {
            updateLastResearchMessage(`\n\n❌ **Research Assistant API Error**: ${err.message}`, false);
          }
          setResearchIsStreaming(false);
          setResearchStatus('idle');
          updateDiagnostics({
            contextTransferStatus: 'failed',
            researchResponseStatus: 'failed',
          });
        },
      });
    } catch {
      setResearchIsStreaming(false);
      setResearchStatus('idle');
      updateDiagnostics({
        contextTransferStatus: 'failed',
        researchResponseStatus: 'failed',
      });
    }
  };

  const handleAnalyzeCodingAgent = () => {
    const prompt = `Analyze what the coding agent has created in project "${sharedContext.projectName}".`;
    handleSend(prompt, true);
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

            <span className="font-semibold text-white text-xs truncate max-w-[200px]">
              {activeSession ? activeSession.title : 'Research Assistant'}
            </span>

            <button
              onClick={createResearchSession}
              className="flex items-center gap-1 px-2 py-0.5 rounded bg-[#21262d] hover:bg-[#30363d] text-white text-[11px] font-mono transition-colors border border-[#30363d] ml-1.5 flex-shrink-0"
              title="Start a new conversation (clears current history)"
            >
              <Plus className="w-3 h-3 text-purple-400" />
              <span>New Chat</span>
            </button>
          </div>

          {/* Right: Share & More Menu */}
          <div className="flex items-center gap-1.5">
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

          {/* Action Buttons: Analyze Coding Agent & Inspect Payload */}
          <div className="flex items-center gap-1.5">
            <button
              onClick={handleAnalyzeCodingAgent}
              className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-medium text-[11px] shadow-sm transition-all group"
              title="Retrieve latest shared context and ask Research Assistant to evaluate it"
            >
              <Sparkles className="w-3.5 h-3.5 text-purple-200 group-hover:rotate-12 transition-transform" />
              <span>Analyze Coding Agent</span>
            </button>

            <button
              onClick={() => setIsDiagnosticsOpen(true)}
              className="flex items-center gap-1 px-2 py-1 rounded bg-[#161b22] hover:bg-[#21262d] border border-[#30363d] text-[11px] text-[#8b949e] hover:text-white transition-colors"
              title="Inspect exact context payload transferred across the bridge"
            >
              <Eye className="w-3 h-3 text-cyan-400" />
              <span className="font-mono">Payload</span>
            </button>
          </div>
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

                  {/* Actionable Research Recommendation Card with One-Click Transfer to Coding Agent */}
                  {(() => {
                    const rec = msg.recommendationPayload || (msg.sender === 'assistant' ? (() => {
                      const parsed = extractRecommendationBlock(msg.content);
                      return parsed ? { id: `rec-${msg.id}`, title: parsed.title, description: parsed.description, status: 'suggested' as const } : null;
                    })() : null);

                    if (!rec) return null;

                    return (
                      <div className="mt-2.5 p-3 rounded-xl bg-purple-950/25 border border-purple-500/50 shadow-md space-y-2 font-sans animate-in fade-in duration-150">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-1.5">
                            <Lightbulb className="w-4 h-4 text-purple-400" />
                            <span className="text-xs font-semibold text-white">Actionable Research Recommendation</span>
                          </div>
                          <span className={`text-[10px] font-mono px-2 py-0.5 rounded border uppercase font-medium ${
                            rec.status === 'approved' || rec.status === 'sent_to_coder'
                              ? 'bg-emerald-950/70 text-emerald-300 border-emerald-800'
                              : 'bg-purple-900/50 text-purple-200 border-purple-700/60'
                          }`}>
                            {rec.status === 'approved' || rec.status === 'sent_to_coder' ? 'Approved & Staged' : 'Suggested Action'}
                          </span>
                        </div>

                        <div className="text-xs font-medium text-white">{rec.title}</div>
                        <p className="text-[11px] text-[#8b949e] font-sans leading-relaxed">{rec.description}</p>

                        <div className="pt-1 flex items-center justify-end">
                          <button
                            onClick={() => {
                              setRecModalData({
                                id: rec.id,
                                title: rec.title,
                                description: rec.description,
                              });
                            }}
                            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white text-xs font-medium shadow transition-all hover:scale-[1.02] active:scale-[0.98]"
                            title="Approve recommendation and transfer structured instruction to Coding Agent"
                          >
                            <span>Approve &amp; Send to Coding Agent</span>
                            <ArrowRight className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })()}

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
          {/* Popover menu for the yellow-circled + button */}
          {isAttachmentMenuOpen && (
            <>
              <div 
                className="fixed inset-0 z-30" 
                onClick={() => setIsAttachmentMenuOpen(false)} 
              />
              <div className="absolute left-3 bottom-16 w-80 bg-[#161b22] border border-[#30363d] rounded-2xl shadow-2xl p-2.5 z-40 text-xs text-[#c9d1d9] space-y-2 animate-in fade-in zoom-in-95 duration-100">
                <div className="px-2 py-1 text-[11px] font-semibold text-[#8b949e] border-b border-[#21262d] flex items-center justify-between">
                  <span>ATTACHMENTS &amp; QUICK TOOLS</span>
                  <button onClick={() => setIsAttachmentMenuOpen(false)} className="hover:text-white">
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* Attach Files & Images */}
                <div className="space-y-0.5">
                  <button
                    onClick={() => fileInputRef.current?.click()}
                    className="w-full text-left px-2.5 py-1.5 hover:bg-[#21262d] rounded-lg flex items-center gap-2.5 transition-colors group"
                  >
                    <div className="p-1.5 rounded-lg bg-blue-500/10 text-blue-400 group-hover:bg-blue-500/20">
                      <FileText className="w-3.5 h-3.5" />
                    </div>
                    <div>
                      <div className="font-medium text-white">Attach File / Code</div>
                      <div className="text-[10px] text-[#8b949e]">Upload source code, JSON, logs or markdown</div>
                    </div>
                  </button>

                  <button
                    onClick={() => imageInputRef.current?.click()}
                    className="w-full text-left px-2.5 py-1.5 hover:bg-[#21262d] rounded-lg flex items-center gap-2.5 transition-colors group"
                  >
                    <div className="p-1.5 rounded-lg bg-purple-500/10 text-purple-400 group-hover:bg-purple-500/20">
                      <Image className="w-3.5 h-3.5" />
                    </div>
                    <div>
                      <div className="font-medium text-white">Attach Screenshot / Image</div>
                      <div className="text-[10px] text-[#8b949e]">Upload UI designs or error screenshots</div>
                    </div>
                  </button>
                </div>

                <div className="border-t border-[#21262d] my-1" />

                {/* Live Context & Web Tools */}
                <div className="space-y-0.5">
                  <button
                    onClick={handleInjectSharedContext}
                    className="w-full text-left px-2.5 py-1.5 hover:bg-[#21262d] rounded-lg flex items-center gap-2.5 transition-colors group"
                  >
                    <div className="p-1.5 rounded-lg bg-emerald-500/10 text-emerald-400 group-hover:bg-emerald-500/20">
                      <Sparkles className="w-3.5 h-3.5" />
                    </div>
                    <div>
                      <div className="font-medium text-white">Inject Coding Agent Context</div>
                      <div className="text-[10px] text-[#8b949e]">Pull touched files &amp; implemented tasks</div>
                    </div>
                  </button>

                  <button
                    onClick={() => {
                      setWebSearchEnabled(!webSearchEnabled);
                      setIsAttachmentMenuOpen(false);
                    }}
                    className="w-full text-left px-2.5 py-1.5 hover:bg-[#21262d] rounded-lg flex items-center justify-between transition-colors group"
                  >
                    <div className="flex items-center gap-2.5">
                      <div className="p-1.5 rounded-lg bg-cyan-500/10 text-cyan-400 group-hover:bg-cyan-500/20">
                        <Globe className="w-3.5 h-3.5" />
                      </div>
                      <div>
                        <div className="font-medium text-white">Search the Web</div>
                        <div className="text-[10px] text-[#8b949e]">Fetch latest docs &amp; answers</div>
                      </div>
                    </div>
                    <span className={`text-[10px] font-mono px-1.5 py-0.5 rounded ${webSearchEnabled ? 'bg-cyan-950 text-cyan-300 border border-cyan-800' : 'bg-[#21262d] text-[#8b949e]'}`}>
                      {webSearchEnabled ? 'ON' : 'OFF'}
                    </span>
                  </button>
                </div>

                <div className="border-t border-[#21262d] my-1" />

                {/* Analysis Templates */}
                <div className="px-2 pt-0.5 text-[10px] font-semibold text-[#8b949e] uppercase tracking-wider">
                  Quick Analysis Templates
                </div>
                <div className="grid grid-cols-2 gap-1 pt-1">
                  <button
                    onClick={() => handleApplyTemplate(`Analyze the architecture of project "${sharedContext.projectName}". Assess component modularity, state management structure, and separation of concerns.`)}
                    className="p-1.5 hover:bg-[#21262d] rounded-lg text-left border border-[#21262d] hover:border-[#30363d] transition-colors"
                  >
                    <div className="flex items-center gap-1 text-white font-medium text-[11px]">
                      <Cpu className="w-3 h-3 text-indigo-400" />
                      <span>Architecture</span>
                    </div>
                    <div className="text-[10px] text-[#8b949e] truncate">Modularity &amp; stack review</div>
                  </button>

                  <button
                    onClick={() => handleApplyTemplate(`Perform a security audit on project "${sharedContext.projectName}". Check authentication flow, input validation, sensitive keys handling, and edge cases.`)}
                    className="p-1.5 hover:bg-[#21262d] rounded-lg text-left border border-[#21262d] hover:border-[#30363d] transition-colors"
                  >
                    <div className="flex items-center gap-1 text-white font-medium text-[11px]">
                      <ShieldCheck className="w-3 h-3 text-emerald-400" />
                      <span>Security Audit</span>
                    </div>
                    <div className="text-[10px] text-[#8b949e] truncate">Auth &amp; vulnerability check</div>
                  </button>

                  <button
                    onClick={() => handleApplyTemplate(`Review project "${sharedContext.projectName}" for performance bottlenecks, re-rendering issues, bundle size, and async execution efficiency.`)}
                    className="p-1.5 hover:bg-[#21262d] rounded-lg text-left border border-[#21262d] hover:border-[#30363d] transition-colors"
                  >
                    <div className="flex items-center gap-1 text-white font-medium text-[11px]">
                      <Zap className="w-3 h-3 text-amber-400" />
                      <span>Performance</span>
                    </div>
                    <div className="text-[10px] text-[#8b949e] truncate">Speed &amp; bundle sizing</div>
                  </button>

                  <button
                    onClick={() => handleApplyTemplate(`Draft a unit and integration test strategy for the components in "${sharedContext.projectName}", covering edge cases and failure modes.`)}
                    className="p-1.5 hover:bg-[#21262d] rounded-lg text-left border border-[#21262d] hover:border-[#30363d] transition-colors"
                  >
                    <div className="flex items-center gap-1 text-white font-medium text-[11px]">
                      <Paperclip className="w-3 h-3 text-purple-400" />
                      <span>Test Specs</span>
                    </div>
                    <div className="text-[10px] text-[#8b949e] truncate">Unit &amp; E2E scenarios</div>
                  </button>
                </div>
              </div>
            </>
          )}

          {/* Hidden File Inputs */}
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileUpload}
            className="hidden"
            accept=".ts,.tsx,.js,.jsx,.py,.java,.cpp,.c,.json,.md,.txt,.html,.css,.sql"
          />
          <input
            type="file"
            ref={imageInputRef}
            onChange={handleImageUpload}
            className="hidden"
            accept="image/*"
          />

          <div className="rounded-2xl border border-[#30363d] bg-[#0d1117] focus-within:border-purple-500 transition-colors p-2 shadow-lg space-y-2">
            {/* Active Attachment Chips Bar */}
            {(attachedFiles.length > 0 || webSearchEnabled) && (
              <div className="flex flex-wrap items-center gap-1.5 px-1 pt-0.5">
                {webSearchEnabled && (
                  <span className="flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-cyan-950/80 border border-cyan-800 text-[10px] text-cyan-300">
                    <Globe className="w-3 h-3 text-cyan-400" />
                    <span>Web Search Active</span>
                    <button
                      onClick={() => setWebSearchEnabled(false)}
                      className="hover:text-white ml-0.5"
                    >
                      <X className="w-2.5 h-2.5" />
                    </button>
                  </span>
                )}
                {attachedFiles.map((file) => (
                  <span
                    key={file.id}
                    className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#161b22] border border-[#30363d] text-[10px] text-[#c9d1d9]"
                  >
                    {file.type === 'image' ? (
                      <Image className="w-3 h-3 text-purple-400" />
                    ) : (
                      <FileText className="w-3 h-3 text-blue-400" />
                    )}
                    <span className="font-medium text-white truncate max-w-[120px]">{file.name}</span>
                    <span className="text-[9px] text-[#8b949e]">({file.size})</span>
                    <button
                      onClick={() => removeAttachment(file.id)}
                      className="hover:text-white ml-0.5"
                    >
                      <X className="w-2.5 h-2.5" />
                    </button>
                  </span>
                ))}
              </div>
            )}

            <div className="flex items-center gap-2">
              {/* Attachment + Button */}
              <button
                onClick={() => setIsAttachmentMenuOpen(!isAttachmentMenuOpen)}
                className={`p-1.5 rounded-full transition-colors ${
                  isAttachmentMenuOpen 
                    ? 'bg-purple-600 text-white' 
                    : 'hover:bg-[#21262d] text-[#8b949e] hover:text-white'
                }`}
                title="Attachments, Tools &amp; Analysis Templates"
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
                placeholder="Ask Research Assistant, attach code, or query shared context..."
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
                ) : (researchInput.trim() || attachedFiles.length > 0) ? (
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
