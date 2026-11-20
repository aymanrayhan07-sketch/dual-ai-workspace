import React, { useRef, useEffect, useState } from 'react';
import { 
  Menu, 
  Search, 
  PanelRight, 
  Send, 
  Square, 
  Cpu, 
  RotateCw, 
  Copy, 
  Check, 
  CheckCircle2, 
  Sparkles,
  Paperclip,
  Folder,
  AtSign,
  Play,
  Globe,
  FileCode,
  ExternalLink,
  ChevronRight,
  Plus,
  RotateCcw,
  Activity
} from 'lucide-react';
import { useWorkspaceStore } from '../../stores/workspaceStore';
import { ToolCallItem } from '../../types';
import { LLMClientService } from '../../services/llmClientService';
import { DualAgentRuntime, PendingToolApproval } from '../../services/dualAgentRuntime';
import { MockAgentSimulator } from '../../services/mockAgentSimulator';
import { EnhancedModelSelector } from '../chat/EnhancedModelSelector';
import { MarkdownMessage } from '../chat/MarkdownMessage';
import { PermissionGateModal } from '../chat/PermissionGateModal';
import { CodingAgentSidebar } from '../navigation/CodingAgentSidebar';
import { CodingAgentUtilityPanel } from '../navigation/CodingAgentUtilityPanel';
import { CodeEditorView } from '../workspace/CodeEditorView';
import { ProjectExplorerView } from '../workspace/ProjectExplorerView';
import { TerminalView } from '../workspace/TerminalView';
import { AppPreviewView } from '../workspace/AppPreviewView';

interface CodingAgentWorkspaceProps {
  onOpenSettings: () => void;
}

export const CodingAgentWorkspace: React.FC<CodingAgentWorkspaceProps> = ({
  onOpenSettings,
}) => {
  const {
    isLeftSidebarOpen,
    setIsLeftSidebarOpen,
    isLeftUtilityOpen,
    setIsLeftUtilityOpen,
    setIsQuickFileFinderOpen,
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
    coderSessions,
    activeCoderSessionId,
    activeProjectPath,
    updateSharedContext,
    sharedContext,
    hasApiKey,
    models,
    coderViewMode,
    setCoderViewMode,
    openFileInEditor,
    workspaceMode,
    setWorkspaceMode,
    isMockMode,
    recordAgentEvent,
    setIsDiagnosticsOpen,
    resetSharedSession,
  } = useWorkspaceStore();

  const [pendingApproval, setPendingApproval] = useState<PendingToolApproval | null>(null);
  const [isAddContextOpen, setIsAddContextOpen] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  const activeSession = coderSessions.find(s => s.id === activeCoderSessionId) || coderSessions[0];

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [coderMessages, coderStatus, coderIsStreaming]);

  const handleCopy = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1500);
  };

  const handleSend = async () => {
    if (!coderInput.trim()) return;

    const userText = coderInput;
    setCoderInput('');
    setIsAddContextOpen(false);

    if (coderViewMode !== 'chat') {
      setCoderViewMode('chat');
    }

    addCoderMessage({
      sender: 'user',
      content: userText,
      modelUsed: coderModel,
      providerUsed: coderProvider,
    });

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

    // If in Mock Mode, run simulated development workflow without requiring API key
    if (isMockMode) {
      setCoderStatus('planning');
      if (userText.toLowerCase().includes('login') || userText.toLowerCase().includes('test')) {
        await MockAgentSimulator.runFullScenario();
      } else {
        recordAgentEvent({
          type: 'task_started',
          description: `Started task: "${userText.slice(0, 50)}"`,
          isMock: true,
          data: { taskName: userText.slice(0, 50) },
        });

        addCoderMessage({
          sender: 'assistant',
          content: `Simulated Coding Agent (Mock Mode) received task: "${userText}".\n\nTo observe the full end-to-end simulation of Login component creation, App integration, TS2304 error encountering, and error resolution, click **Run Test Scenario** above or in the Diagnostics window.`,
          modelUsed: `${coderModel} (Mock)`,
          providerUsed: coderProvider,
        });

        recordAgentEvent({
          type: 'task_completed',
          description: `Completed mock evaluation: "${userText.slice(0, 50)}"`,
          isMock: true,
          data: { taskName: userText.slice(0, 50) },
        });
      }
      setCoderStatus('idle');
      return;
    }

    if (!hasApiKey(coderProvider)) {
      addCoderMessage({
        sender: 'assistant',
        content: `❌ **API Key Required for ${coderProvider.toUpperCase()}**\n\nNo API key is configured for **${coderProvider.toUpperCase()}** in OS safeStorage. Please configure your key in **Settings** (top-right gear icon) or switch to **Mock Mode** using the top title bar.`,
        modelUsed: coderModel,
        providerUsed: coderProvider,
      });
      return;
    }

    setCoderStatus('planning');
    abortControllerRef.current = new AbortController();

    const isLlmTest = workspaceMode === 'llm_test';
    const systemPrompt = isLlmTest
      ? DualAgentRuntime.getConversationalPrompt({
          projectName: sharedContext.projectName,
          rootPath: activeProjectPath,
          techStack: sharedContext.techStack,
        })
      : DualAgentRuntime.getAgentSystemPrompt({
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
        systemPrompt,
        messages: historyMessages,
        signal: abortControllerRef.current.signal,
        onChunk: (chunk) => {
          accumulatedText += chunk;
          updateLastCoderMessage(accumulatedText, true);

          if (!isLlmTest) {
            if (accumulatedText.includes('<read_file')) {
              setCoderStatus('reading_files');
            } else if (accumulatedText.includes('<write_file') || accumulatedText.includes('<replace_in_file')) {
              setCoderStatus('writing_code');
            } else if (accumulatedText.includes('<execute_command')) {
              setCoderStatus('executing_command');
            }
          }
        },
        onComplete: async (fullText) => {
          if (isLlmTest) {
            updateLastCoderMessage(fullText, false);
            setCoderIsStreaming(false);
            setCoderStatus('idle');
            recordAgentEvent({
              type: 'task_completed',
              description: `Advisory response on "${userText.slice(0, 50)}"`,
              isMock: false,
              data: { topic: userText.slice(0, 50), mode: 'llm_test' },
            });
            return;
          }

          const parsedTools = DualAgentRuntime.parseToolCalls(fullText);
          const toolCallItems: ToolCallItem[] = [];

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

              toolCallItems.push({
                id: `tc-${Date.now()}-${toolCallItems.length}`,
                name: tool.name as any,
                parameters: tool.parameters,
                output: toolResult.output,
                error: toolResult.error,
                status: toolResult.success ? 'completed' : 'failed',
                requiresConfirmation: false,
              });

              // Pass every real tool execution through the unified shared-context pipeline
              if (tool.name === 'write_file' || tool.name === 'replace_in_file') {
                recordAgentEvent({
                  type: tool.name === 'write_file' ? 'file_created' : 'file_modified',
                  description: `${tool.name === 'write_file' ? 'Created' : 'Modified'} ${tool.parameters.path}`,
                  isMock: false,
                  data: {
                    path: tool.parameters.path,
                    summary: `Live Coding Agent ${tool.name === 'write_file' ? 'created' : 'modified'} ${tool.parameters.path}`,
                    diffSnippet: tool.parameters.content?.slice(0, 300) || tool.parameters.replace?.slice(0, 300),
                  },
                });
              } else if (tool.name === 'read_file') {
                recordAgentEvent({
                  type: 'file_read',
                  description: `Read file: ${tool.parameters.path}`,
                  isMock: false,
                  data: { path: tool.parameters.path },
                });
              } else if (tool.name === 'execute_command') {
                recordAgentEvent({
                  type: 'command_executed',
                  description: `Executed command: ${tool.parameters.command}`,
                  isMock: false,
                  data: { command: tool.parameters.command, output: toolResult.output },
                });
                if (!toolResult.success) {
                  recordAgentEvent({
                    type: 'error_encountered',
                    description: toolResult.error || 'Command execution failed',
                    isMock: false,
                    data: { message: toolResult.error, context: tool.parameters.command },
                  });
                }
              } else if (tool.name === 'delete_file') {
                recordAgentEvent({
                  type: 'file_deleted',
                  description: `Deleted file: ${tool.parameters.path}`,
                  isMock: false,
                  data: { path: tool.parameters.path },
                });
              }
            }
          }

          // Clean prose by stripping raw XML tool tags so the conversation displays natural text with structured cards
          const cleanText = DualAgentRuntime.stripToolCalls(fullText) || (parsedTools.length > 0 ? 'Executed the requested development operations:' : fullText);
          updateLastCoderMessage(cleanText, false, toolCallItems.length > 0 ? toolCallItems : undefined);
          setCoderIsStreaming(false);
          setCoderStatus('idle');

          recordAgentEvent({
            type: 'task_completed',
            description: `Completed task: "${userText.slice(0, 50)}"`,
            isMock: false,
            data: { taskName: userText.slice(0, 50) },
          });
        },
        onError: (err) => {
          if (err.name === 'AbortError') {
            updateLastCoderMessage(accumulatedText + '\n\n*(Operation cancelled by user)*', false);
          } else {
            updateLastCoderMessage(`\n\n❌ **Coding Agent API Error**: ${err.message}`, false);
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

  return (
    <div className="flex h-full w-full bg-[#0d1117] text-[#c9d1d9] overflow-hidden select-none font-sans relative">
      {/* 1. In-Panel Navigation Sidebar (Collapsible) */}
      <CodingAgentSidebar onOpenSettings={onOpenSettings} />

      {/* 2. Central Agent Workspace Column */}
      <div className="flex-1 flex flex-col h-full min-w-[280px] overflow-hidden relative">
        {/* Workspace Sub-Header */}
        <div className="h-11 px-3 bg-[#161b22] border-b border-[#30363d] flex items-center justify-between flex-shrink-0 select-none">
          {/* Left: Hamburger & Conversation Title */}
          <div className="flex items-center gap-2 truncate">
            <button
              onClick={() => {
                if (!isLeftSidebarOpen) {
                  setIsLeftUtilityOpen(false); // Close tools panel to prevent cramped layout
                }
                setIsLeftSidebarOpen(!isLeftSidebarOpen);
              }}
              className="p-1 hover:bg-[#21262d] rounded text-[#8b949e] hover:text-white transition-colors"
              title="Toggle Navigation Sidebar"
            >
              <Menu className="w-4 h-4" />
            </button>

            <span className="font-semibold text-white text-xs truncate max-w-[200px]">
              {activeSession ? activeSession.title : 'Coding Agent'}
            </span>
          </div>

          {/* Right: Quick Search & Tool Panel Toggle */}
          <div className="flex items-center gap-1.5">
            <button
              onClick={() => setIsQuickFileFinderOpen(true)}
              className="p-1.5 hover:bg-[#21262d] rounded text-[#8b949e] hover:text-white transition-colors"
              title="Quick File Finder (Ctrl+P)"
            >
              <Search className="w-3.5 h-3.5" />
            </button>

            <button
              onClick={() => {
                if (!isLeftUtilityOpen) {
                  setIsLeftSidebarOpen(false); // Close navigation sidebar to prevent cramped layout
                }
                setIsLeftUtilityOpen(!isLeftUtilityOpen);
              }}
              className={`p-1.5 rounded transition-colors ${
                isLeftUtilityOpen
                  ? 'bg-blue-600/20 text-blue-400 border border-blue-500/30'
                  : 'hover:bg-[#21262d] text-[#8b949e] hover:text-white'
              }`}
              title="Toggle Tool Panel (Review, Files, Terminal, Browser)"
            >
              <PanelRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Model Selector Bar */}
        <div className="px-3 py-1.5 bg-[#0d1117] border-b border-[#21262d] flex items-center justify-between text-xs flex-shrink-0">
          <div className="flex items-center gap-2">
            <span className="text-[11px] text-[#8b949e] font-medium">Coding Model:</span>
            <EnhancedModelSelector
              currentModelId={coderModel}
              currentProvider={coderProvider}
              onSelectModel={(modelId, provider) => {
                setCoderModel(modelId);
                setCoderProvider(provider);
              }}
              targetPanel="coding_agent"
            />
          </div>

          {coderStatus !== 'idle' ? (
            <span className="text-[10px] text-blue-400 animate-pulse font-mono flex items-center gap-1">
              <Cpu className="w-3 h-3 animate-spin" /> {coderStatus.replace('_', ' ')}...
            </span>
          ) : (
            <span className="text-[10px] text-emerald-400 font-mono">● Ready</span>
          )}
        </div>

        {/* Mock Mode Simulation Bar */}
        {isMockMode && (
          <div className="px-3 py-1.5 bg-amber-950/20 border-b border-amber-900/40 flex items-center justify-between text-xs flex-shrink-0 animate-in fade-in duration-150">
            <div className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" />
              <span className="text-[11px] font-mono text-amber-300 font-semibold">Mock Mode</span>
              <span className="text-[10px] text-[#8b949e] hidden sm:inline">(No API keys needed)</span>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => MockAgentSimulator.runFullScenario()}
                className="flex items-center gap-1 px-2.5 py-0.5 rounded bg-amber-600/30 hover:bg-amber-600/50 border border-amber-500/50 text-amber-200 text-[11px] font-medium transition-colors"
                title="Simulate: Read files -> Create Login.tsx -> Update App.tsx -> TS2304 Error & Resolution -> Complete"
              >
                <Play className="w-3 h-3 fill-current text-amber-400" />
                <span>Run Test Scenario</span>
              </button>

              <button
                onClick={resetSharedSession}
                className="flex items-center gap-1 px-2 py-0.5 rounded bg-[#21262d] hover:bg-[#30363d] text-[#8b949e] hover:text-white text-[11px] transition-colors"
                title="Reset session to clean baseline"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Reset</span>
              </button>
            </div>
          </div>
        )}

        {/* LLM Test Mode Advisory Bar */}
        {workspaceMode === 'llm_test' && (
          <div className="px-3 py-1.5 bg-blue-950/25 border-b border-blue-900/40 flex items-center justify-between text-xs flex-shrink-0 animate-in fade-in duration-150">
            <div className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-blue-400 animate-pulse" />
              <span className="text-[11px] font-mono text-blue-300 font-semibold">LLM Test Mode</span>
              <span className="text-[10px] text-[#8b949e] hidden sm:inline">(Conversational code testing & advisory; filesystem tools paused)</span>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => setWorkspaceMode('full_integration')}
                className="flex items-center gap-1 px-2.5 py-0.5 rounded bg-blue-600/30 hover:bg-blue-600/50 border border-blue-500/50 text-blue-200 text-[11px] font-medium transition-colors"
                title="Switch to Full Integration Mode with autonomous file and command tools"
              >
                <span>Enable Autonomous Tools ↗</span>
              </button>
            </div>
          </div>
        )}

        {/* Workspace Body Area */}
        <div className="flex-1 overflow-hidden relative">
          {coderViewMode === 'chat' && (
            <div className="h-full overflow-y-auto p-4 space-y-4">
              {/* Structured Summary Header Card */}
              <div className="bg-[#161b22] border border-[#30363d] rounded-2xl p-4 space-y-3 shadow-md">
                <div className="text-sm font-semibold text-white">
                  {activeSession?.title || 'Dual AI Workspace Architecture'}
                </div>
                <p className="text-xs text-[#8b949e] leading-relaxed">
                  {sharedContext.projectObjective}
                </p>

                {/* Structured Changes Badge matching reference */}
                <div className="flex items-center justify-between pt-1">
                  <div className="flex items-center gap-2 text-xs font-mono">
                    <span className="text-[#c9d1d9]">{sharedContext.filesTouched.length} files changed</span>
                    <span className="text-emerald-400 font-semibold">+2350</span>
                    <span className="text-rose-400 font-semibold">-241</span>
                  </div>

                  <button
                    onClick={() => {
                      setCoderViewMode('files');
                      setIsLeftUtilityOpen(true);
                    }}
                    className="flex items-center gap-1.5 px-3 py-1 bg-[#21262d] hover:bg-[#30363d] border border-[#30363d] rounded-md text-xs font-medium text-white transition-colors"
                  >
                    <span>Review</span>
                    <ChevronRight className="w-3 h-3" />
                  </button>
                </div>
              </div>

              {/* Messages Stream */}
              {coderMessages.map((msg) => (
                <div key={msg.id} className="space-y-2">
                  {msg.sender === 'user' ? (
                    <div className="bg-[#161b22] border border-[#30363d] rounded-xl p-3.5 text-xs text-white leading-relaxed font-sans shadow-sm">
                      {msg.content}
                    </div>
                  ) : (
                    <div className="bg-[#0d1117] border border-[#21262d] rounded-xl p-3.5 space-y-2.5 text-xs text-[#c9d1d9] leading-relaxed shadow-sm">
                      <MarkdownMessage content={msg.content} />

                      {/* Structured Activity Cards (No Raw XML) */}
                      {msg.toolCalls && msg.toolCalls.length > 0 && (
                        <div className="space-y-1.5 pt-2 border-t border-[#21262d]">
                          {msg.toolCalls.map((tc) => (
                            <div
                              key={tc.id}
                              className="bg-[#161b22] border border-[#30363d] rounded-xl p-2.5 font-mono text-[11px] text-[#8b949e] overflow-hidden w-full shadow-sm"
                            >
                              <div className="flex items-center justify-between gap-2 min-w-0">
                                <div className="flex items-center gap-1.5 min-w-0 flex-1">
                                  <span className="px-2 py-0.5 rounded bg-blue-950/80 border border-blue-800 text-[10px] font-mono font-medium text-blue-400 flex-shrink-0 whitespace-nowrap">
                                    {tc.name === 'write_file' ? 'Write File' : tc.name === 'read_file' ? 'Read File' : 'Execute'}
                                  </span>
                                  <span className="text-white font-mono text-xs truncate min-w-0" title={tc.parameters.path || tc.parameters.command}>
                                    {tc.parameters.path || tc.parameters.command}
                                  </span>
                                </div>
                                <span className="text-emerald-400 flex items-center gap-1 text-[10px] flex-shrink-0 whitespace-nowrap bg-emerald-950/40 border border-emerald-900/60 px-2 py-0.5 rounded-full">
                                  <CheckCircle2 className="w-3 h-3 flex-shrink-0 text-emerald-400" />
                                  <span>completed</span>
                                </span>
                              </div>
                              {tc.output && (
                                <div className="mt-1.5 p-2 bg-[#0d1117] border border-[#21262d] rounded text-emerald-300 text-[10px] whitespace-pre-wrap break-all max-h-36 overflow-y-auto">
                                  {tc.output}
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      )}

                      <div className="flex items-center gap-2 pt-1 text-[#8b949e]">
                        <button
                          onClick={() => handleCopy(msg.id, msg.content)}
                          className="p-1 hover:text-white transition-colors"
                          title="Copy message"
                        >
                          {copiedId === msg.id ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ))}

              <div ref={messagesEndRef} />
            </div>
          )}

          {coderViewMode === 'files' && <ProjectExplorerView />}
          {coderViewMode === 'editor' && <CodeEditorView />}
          {coderViewMode === 'terminal' && <TerminalView />}
          {coderViewMode === 'preview' && <AppPreviewView />}
        </div>

        {/* 4. Bottom Input Box with Add Context Popover matching Image 6 */}
        <div className="p-3 bg-[#161b22] border-t border-[#30363d] flex-shrink-0 relative">
          {/* Add Context Popover */}
          {isAddContextOpen && (
            <>
              <div className="fixed inset-0 z-30" onClick={() => setIsAddContextOpen(false)} />
              <div className="absolute bottom-full left-3 mb-2 w-44 bg-[#161b22] border border-[#30363d] rounded-xl shadow-2xl py-1 z-40 text-xs text-[#c9d1d9] space-y-0.5 animate-in fade-in duration-100">
                <div className="px-2.5 py-1 text-[10px] uppercase font-mono text-[#8b949e]">Add Context</div>
                <button
                  onClick={() => {
                    setIsQuickFileFinderOpen(true);
                    setIsAddContextOpen(false);
                  }}
                  className="w-full text-left px-2.5 py-1.5 hover:bg-[#21262d] flex items-center gap-2"
                >
                  <Paperclip className="w-3.5 h-3.5 text-blue-400" />
                  <span>Files</span>
                </button>
                <button
                  onClick={() => {
                    setCoderViewMode('files');
                    setIsAddContextOpen(false);
                  }}
                  className="w-full text-left px-2.5 py-1.5 hover:bg-[#21262d] flex items-center gap-2"
                >
                  <Folder className="w-3.5 h-3.5 text-amber-400" />
                  <span>Folder</span>
                </button>
                <button
                  onClick={() => {
                    setCoderInput(coderInput + ' @workspace ');
                    setIsAddContextOpen(false);
                  }}
                  className="w-full text-left px-2.5 py-1.5 hover:bg-[#21262d] flex items-center gap-2"
                >
                  <AtSign className="w-3.5 h-3.5 text-purple-400" />
                  <span>Mentions</span>
                </button>
                <button
                  onClick={() => {
                    setCoderInput(coderInput + ' /plan ');
                    setIsAddContextOpen(false);
                  }}
                  className="w-full text-left px-2.5 py-1.5 hover:bg-[#21262d] flex items-center gap-2"
                >
                  <Play className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Actions</span>
                </button>
                <button
                  onClick={() => {
                    setCoderViewMode('preview');
                    setIsAddContextOpen(false);
                  }}
                  className="w-full text-left px-2.5 py-1.5 hover:bg-[#21262d] flex items-center gap-2"
                >
                  <Globe className="w-3.5 h-3.5 text-cyan-400" />
                  <span>Browser</span>
                </button>
              </div>
            </>
          )}

          <div className="rounded-xl border border-[#30363d] bg-[#0d1117] focus-within:border-blue-500 transition-colors p-2 shadow-lg">
            <textarea
              ref={textareaRef}
              rows={2}
              value={coderInput}
              onChange={(e) => setCoderInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleSend();
                }
              }}
              placeholder="Ask anything, @ to mention, / for actions"
              className="w-full bg-transparent text-xs text-white placeholder-[#8b949e] resize-none focus:outline-none font-sans"
            />

            <div className="flex items-center justify-between pt-1">
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setIsAddContextOpen(!isAddContextOpen)}
                  className="p-1 hover:bg-[#21262d] rounded text-[#8b949e] hover:text-white transition-colors"
                  title="Add Context"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>

              <div className="flex items-center gap-2">
                {coderIsStreaming ? (
                  <button
                    onClick={() => abortControllerRef.current?.abort()}
                    className="flex items-center gap-1 px-3 py-1 bg-rose-600 hover:bg-rose-500 text-white rounded-lg text-xs font-medium transition-colors shadow-sm"
                  >
                    <Square className="w-3 h-3 fill-current" />
                    <span>Stop</span>
                  </button>
                ) : (
                  <button
                    onClick={handleSend}
                    disabled={!coderInput.trim() || coderStatus !== 'idle'}
                    className={`flex items-center gap-1 px-3 py-1 rounded-lg text-xs font-semibold transition-all shadow-sm ${
                      coderInput.trim() && coderStatus === 'idle'
                        ? 'bg-blue-600 hover:bg-blue-500 text-white cursor-pointer'
                        : 'bg-[#21262d] text-[#484f58] cursor-default'
                    }`}
                  >
                    <span>Send</span>
                    <Send className="w-3 h-3" />
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 3. In-Panel Right Tool Panel (Collapsible) */}
      <CodingAgentUtilityPanel />

      {/* Permission Gate Approval Modal */}
      <PermissionGateModal
        pendingApproval={pendingApproval}
        onApprove={() => pendingApproval?.resolve(true)}
        onReject={() => pendingApproval?.resolve(false)}
      />
    </div>
  );
};
