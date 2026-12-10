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
        content: `🔑 **API Key Required for ${coderProvider.toUpperCase()}**\n\nPlease configure your **${coderProvider.toUpperCase()}** API key in **Settings** (top-right gear icon) to run live autonomous coding operations, or switch the model selector to a configured provider.`,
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

    const conversationHistory = coderMessages.slice(-8).map((m) => ({
      role: m.sender === 'user' ? ('user' as const) : ('assistant' as const),
      content: m.content,
    }));
    conversationHistory.push({ role: 'user', content: userText });

    addCoderMessage({
      sender: 'assistant',
      content: '',
      modelUsed: coderModel,
      providerUsed: coderProvider,
      isStreaming: true,
    });

    setCoderIsStreaming(true);

    const MAX_REACT_STEPS = 6;
    const accumulatedToolCalls: ToolCallItem[] = [];
    const proseSegments: string[] = [];

    try {
      for (let step = 0; step < MAX_REACT_STEPS; step++) {
        if (abortControllerRef.current.signal.aborted) break;

        let stepText = '';
        await LLMClientService.streamCompletion({
          provider: coderProvider,
          model: coderModel,
          systemPrompt,
          messages: conversationHistory,
          signal: abortControllerRef.current.signal,
          onChunk: (chunk) => {
            stepText += chunk;
            const liveClean = DualAgentRuntime.stripToolCalls(stepText);
            const combinedPreview = [...proseSegments, liveClean].filter(Boolean).join('\n\n');
            updateLastCoderMessage(combinedPreview || 'Thinking...', true, accumulatedToolCalls.length > 0 ? [...accumulatedToolCalls] : undefined);

            if (!isLlmTest) {
              if (stepText.includes('<read_file') || stepText.includes('<list_files')) {
                setCoderStatus('reading_files');
              } else if (stepText.includes('<write_to_file') || stepText.includes('<replace_in_file')) {
                setCoderStatus('writing_code');
              } else if (stepText.includes('<execute_command')) {
                setCoderStatus('executing_command');
              }
            }
          },
        });

        if (abortControllerRef.current.signal.aborted) {
          const cancelledContent = [...proseSegments, DualAgentRuntime.stripToolCalls(stepText)].filter(Boolean).join('\n\n');
          updateLastCoderMessage((cancelledContent ? cancelledContent + '\n\n' : '') + '*(Operation cancelled by user)*', false, accumulatedToolCalls.length > 0 ? accumulatedToolCalls : undefined);
          setCoderIsStreaming(false);
          setCoderStatus('idle');
          return;
        }

        const cleanStepProse = DualAgentRuntime.stripToolCalls(stepText);
        if (cleanStepProse) {
          proseSegments.push(cleanStepProse);
        }

        if (isLlmTest) {
          updateLastCoderMessage(proseSegments.join('\n\n') || stepText, false);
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

        const parsedTools = DualAgentRuntime.parseToolCalls(stepText);
        if (parsedTools.length === 0) {
          break;
        }

        setCoderStatus('writing_code');
        const stepToolResultsSummary: string[] = [];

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

          accumulatedToolCalls.push({
            id: `tc-${Date.now()}-${accumulatedToolCalls.length}`,
            name: tool.name as any,
            parameters: tool.parameters,
            output: toolResult.output,
            error: toolResult.error,
            status: toolResult.success ? 'completed' : 'failed',
            requiresConfirmation: false,
          });

          stepToolResultsSummary.push(
            `[Tool: ${tool.name}] (${toolResult.success ? 'SUCCESS' : 'FAILED'})\nTarget: ${tool.parameters.path || tool.parameters.command || ''}\nOutput:\n${toolResult.success ? toolResult.output : toolResult.error || 'Failed'}`
          );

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

        updateLastCoderMessage(
          proseSegments.join('\n\n') || 'Executing workspace operations...',
          true,
          [...accumulatedToolCalls]
        );

        // Append assistant tool request & tool execution results so the agent reasons over real outputs in the next turn
        conversationHistory.push({ role: 'assistant', content: stepText });
        conversationHistory.push({
          role: 'user',
          content: `[TOOL EXECUTION RESULTS — Step ${step + 1}]\n${stepToolResultsSummary.join('\n\n')}\n\nContinue with the next tool calls if needed, or provide a clear final summary of what was completed.`,
        });
        setCoderStatus('planning');
      }

      const finalText = proseSegments.join('\n\n') || (accumulatedToolCalls.length > 0 ? 'Completed the requested development operations.' : 'Done.');
      updateLastCoderMessage(finalText, false, accumulatedToolCalls.length > 0 ? accumulatedToolCalls : undefined);
      setCoderIsStreaming(false);
      setCoderStatus('idle');

      recordAgentEvent({
        type: 'task_completed',
        description: `Completed task: "${userText.slice(0, 50)}"`,
        isMock: false,
        data: { taskName: userText.slice(0, 50) },
      });
    } catch (err: any) {
      if (err?.name === 'AbortError') {
        updateLastCoderMessage((proseSegments.join('\n\n') || '') + '\n\n*(Operation cancelled by user)*', false, accumulatedToolCalls.length > 0 ? accumulatedToolCalls : undefined);
      } else {
        updateLastCoderMessage(`❌ **Coding Agent API Error**: ${err?.message || 'Unexpected error'}`, false, accumulatedToolCalls.length > 0 ? accumulatedToolCalls : undefined);
      }
      setCoderIsStreaming(false);
      setCoderStatus('idle');
    }
  };

  return (
    <div className="flex h-full w-full bg-[#0c0d12] text-zinc-200 overflow-hidden select-none font-sans relative">
      {/* 1. In-Panel Navigation Sidebar (Collapsible) */}
      <CodingAgentSidebar onOpenSettings={onOpenSettings} />

      {/* 2. Central Agent Workspace Column */}
      <div className="flex-1 flex flex-col h-full min-w-[280px] overflow-hidden relative">
        {/* Workspace Sub-Header */}
        <div className="h-11 px-3.5 bg-[#0e0f16]/90 backdrop-blur-md border-b border-white/[0.08] flex items-center justify-between flex-shrink-0 select-none shadow-sm">
          {/* Left: Hamburger & Conversation Title */}
          <div className="flex items-center gap-2 truncate">
            <button
              onClick={() => {
                if (!isLeftSidebarOpen) {
                  setIsLeftUtilityOpen(false); // Close tools panel to prevent cramped layout
                }
                setIsLeftSidebarOpen(!isLeftSidebarOpen);
              }}
              className="p-1.5 hover:bg-zinc-800/80 rounded-lg text-zinc-400 hover:text-white transition-colors"
              title="Toggle Navigation Sidebar"
            >
              <Menu className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-1.5 truncate">
              <span className="w-1.5 h-1.5 rounded-full bg-cyan-400" />
              <span className="font-medium text-white text-xs truncate max-w-[200px]">
                {activeSession ? activeSession.title : 'Coding Agent'}
              </span>
            </div>
          </div>

          {/* Right: Quick Search & Tool Panel Toggle */}
          <div className="flex items-center gap-1.5">
            <button
              onClick={() => setIsQuickFileFinderOpen(true)}
              className="p-1.5 hover:bg-zinc-800/80 rounded-lg text-zinc-400 hover:text-white transition-colors"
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
              className={`p-1.5 rounded-lg transition-colors ${
                isLeftUtilityOpen
                  ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/30'
                  : 'hover:bg-zinc-800/80 text-zinc-400 hover:text-white'
              }`}
              title="Toggle Tool Panel (Review, Files, Terminal, Browser)"
            >
              <PanelRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Model Selector Bar */}
        <div className="px-3.5 py-1.5 bg-[#0a0b10] border-b border-white/[0.06] flex items-center justify-between text-xs flex-shrink-0">
          <div className="flex items-center gap-2">
            <span className="text-[11px] text-zinc-400 font-medium">Coding Model:</span>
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
            <span className="text-[10px] text-cyan-400 animate-pulse font-mono flex items-center gap-1 bg-cyan-950/40 border border-cyan-800/50 px-2 py-0.5 rounded-full">
              <Cpu className="w-3 h-3 animate-spin text-cyan-400" /> {coderStatus.replace('_', ' ')}...
            </span>
          ) : (
            <span className="text-[10px] text-emerald-400 font-mono bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded-full">
              ● Ready
            </span>
          )}
        </div>

        {/* Mock Mode Simulation Bar */}
        {isMockMode && (
          <div className="px-3.5 py-1.5 bg-amber-950/25 border-b border-amber-500/20 flex items-center justify-between text-xs flex-shrink-0 animate-in fade-in duration-150">
            <div className="flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse shadow-[0_0_6px_rgba(251,191,36,0.8)]" />
              <span className="text-[11px] font-mono text-amber-300 font-medium">Mock Mode</span>
              <span className="text-[10px] text-zinc-400 hidden sm:inline">(Simulated bridge; no API keys needed)</span>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => MockAgentSimulator.runFullScenario()}
                className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-amber-200 text-[11px] font-medium transition-colors shadow-sm"
                title="Simulate: Read files -> Create Login.tsx -> Update App.tsx -> TS2304 Error & Resolution -> Complete"
              >
                <Play className="w-3 h-3 fill-current text-amber-400" />
                <span>Run Test Scenario</span>
              </button>

              <button
                onClick={resetSharedSession}
                className="flex items-center gap-1 px-2 py-0.5 rounded-md bg-zinc-800/80 hover:bg-zinc-700 text-zinc-300 hover:text-white text-[11px] transition-colors border border-white/[0.06]"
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
          <div className="px-3.5 py-1.5 bg-blue-950/25 border-b border-blue-500/20 flex items-center justify-between text-xs flex-shrink-0 animate-in fade-in duration-150">
            <div className="flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-blue-400 animate-pulse shadow-[0_0_6px_rgba(96,165,250,0.8)]" />
              <span className="text-[11px] font-mono text-blue-300 font-medium">LLM Test Mode</span>
              <span className="text-[10px] text-zinc-400 hidden sm:inline">(Conversational advisory; tool actions paused)</span>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => setWorkspaceMode('full_integration')}
                className="flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-blue-500/20 hover:bg-blue-500/30 border border-blue-500/40 text-blue-200 text-[11px] font-medium transition-colors shadow-sm"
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
              {/* Telemetry Status Bar if files are touched */}
              {sharedContext.filesTouched.length > 0 && (
                <div className="bg-[#12131a] border border-white/[0.08] rounded-xl p-3 flex items-center justify-between shadow-sm animate-in fade-in duration-150">
                  <div className="flex items-center gap-2.5 text-xs">
                    <span className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse" />
                    <span className="font-medium text-white font-mono">{sharedContext.filesTouched.length} files modified</span>
                    <span className="text-zinc-500 font-sans">in current workspace session</span>
                  </div>

                  <button
                    onClick={() => {
                      setCoderViewMode('files');
                      setIsLeftUtilityOpen(true);
                    }}
                    className="flex items-center gap-1 px-2.5 py-1 bg-zinc-800 hover:bg-zinc-700 border border-white/[0.08] rounded-md text-xs font-medium text-white transition-colors"
                  >
                    <span>Inspect Files</span>
                    <ChevronRight className="w-3 h-3" />
                  </button>
                </div>
              )}

              {/* Empty State / Welcome Screen when no messages */}
              {coderMessages.length === 0 && (
                <div className="h-full flex flex-col justify-center items-center max-w-lg mx-auto py-8 text-center space-y-6 animate-in fade-in duration-300">
                  <div className="space-y-2">
                    <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-cyan-500/20 to-blue-500/20 border border-cyan-500/30 flex items-center justify-center mx-auto shadow-lg shadow-cyan-500/10">
                      <Sparkles className="w-6 h-6 text-cyan-400" />
                    </div>
                    <h3 className="text-base font-semibold text-white tracking-tight">
                      Antigravity AI Coding Agent
                    </h3>
                    <p className="text-xs text-zinc-400 leading-relaxed max-w-md">
                      Autonomous software development agent equipped with local filesystem tools, terminal execution, and real-time synchronization with the Research Assistant.
                    </p>
                  </div>

                  {/* 4 Quick Action Starter Chips */}
                  <div className="grid grid-cols-2 gap-2.5 w-full text-left">
                    <button
                      onClick={() => setCoderInput('Create a responsive user settings component with dark mode support and local persistence.')}
                      className="p-3 rounded-xl bg-[#12131a]/80 hover:bg-[#181924] border border-white/[0.08] hover:border-cyan-500/40 transition-all text-xs group"
                    >
                      <div className="flex items-center gap-2 font-medium text-white group-hover:text-cyan-300 mb-1">
                        <FileCode className="w-3.5 h-3.5 text-cyan-400" />
                        <span>Build Feature</span>
                      </div>
                      <p className="text-[11px] text-zinc-400 line-clamp-2">
                        Build responsive settings component with theme persistence
                      </p>
                    </button>

                    <button
                      onClick={() => setCoderInput('Inspect project files, package dependencies, and analyze the architectural flow of the application.')}
                      className="p-3 rounded-xl bg-[#12131a]/80 hover:bg-[#181924] border border-white/[0.08] hover:border-blue-500/40 transition-all text-xs group"
                    >
                      <div className="flex items-center gap-2 font-medium text-white group-hover:text-blue-300 mb-1">
                        <Folder className="w-3.5 h-3.5 text-blue-400" />
                        <span>Explore Codebase</span>
                      </div>
                      <p className="text-[11px] text-zinc-400 line-clamp-2">
                        Inspect file tree, tech stack, and state management flow
                      </p>
                    </button>

                    <button
                      onClick={() => setCoderInput('Run project test suite and verification scripts, reporting any errors or warnings in the terminal.')}
                      className="p-3 rounded-xl bg-[#12131a]/80 hover:bg-[#181924] border border-white/[0.08] hover:border-indigo-500/40 transition-all text-xs group"
                    >
                      <div className="flex items-center gap-2 font-medium text-white group-hover:text-indigo-300 mb-1">
                        <Play className="w-3.5 h-3.5 text-indigo-400" />
                        <span>Run Diagnostics</span>
                      </div>
                      <p className="text-[11px] text-zinc-400 line-clamp-2">
                        Execute tests, verify build health, and inspect terminal
                      </p>
                    </button>

                    <button
                      onClick={() => setCoderInput('Scan recent compiler errors or TypeScript type warnings and propose an atomic patch.')}
                      className="p-3 rounded-xl bg-[#12131a]/80 hover:bg-[#181924] border border-white/[0.08] hover:border-emerald-500/40 transition-all text-xs group"
                    >
                      <div className="flex items-center gap-2 font-medium text-white group-hover:text-emerald-300 mb-1">
                        <Activity className="w-3.5 h-3.5 text-emerald-400" />
                        <span>Fix Errors</span>
                      </div>
                      <p className="text-[11px] text-zinc-400 line-clamp-2">
                        Inspect active errors and generate targeted code repairs
                      </p>
                    </button>
                  </div>
                </div>
              )}

              {/* Messages Stream */}
              {coderMessages.map((msg) => (
                <div key={msg.id} className="space-y-2">
                  {msg.sender === 'user' ? (
                    <div className="flex justify-end">
                      <div className="max-w-[85%] rounded-2xl rounded-br-sm bg-gradient-to-br from-zinc-800 to-zinc-900 border border-zinc-700/60 p-3.5 text-xs text-zinc-100 leading-relaxed font-sans shadow-md">
                        <div className="flex items-center justify-between text-[10px] text-zinc-400 border-b border-zinc-700/40 pb-1 mb-1.5">
                          <span className="font-medium text-zinc-300">You</span>
                          <span>Prompt</span>
                        </div>
                        {msg.content}
                      </div>
                    </div>
                  ) : (
                    <div className="bg-[#12131a] border border-white/[0.08] rounded-2xl p-4 space-y-3 text-xs text-zinc-200 leading-relaxed shadow-sm">
                      <div className="flex items-center justify-between border-b border-white/[0.06] pb-2">
                        <div className="flex items-center gap-2">
                          <div className="w-5 h-5 rounded-md bg-cyan-500/15 border border-cyan-500/30 flex items-center justify-center text-cyan-400 font-bold text-xs">
                            ⚡
                          </div>
                          <span className="font-semibold text-white text-xs">Coding Agent</span>
                          <span className="text-[10px] font-mono text-zinc-400 px-1.5 py-0.5 rounded bg-zinc-900 border border-white/[0.08]">
                            {msg.modelUsed || coderModel}
                          </span>
                        </div>
                        <button
                          onClick={() => handleCopy(msg.id, msg.content)}
                          className="p-1 hover:text-white text-zinc-500 transition-colors"
                          title="Copy message"
                        >
                          {copiedId === msg.id ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                        </button>
                      </div>

                      <MarkdownMessage content={msg.content} />

                      {/* Structured Activity Cards (No Raw XML) */}
                      {msg.toolCalls && msg.toolCalls.length > 0 && (
                        <div className="space-y-2 pt-2 border-t border-white/[0.06]">
                          {msg.toolCalls.map((tc) => (
                            <div
                              key={tc.id}
                              className="bg-[#090a0f] border border-white/[0.08] rounded-xl p-3 font-mono text-[11px] text-zinc-400 overflow-hidden w-full shadow-inner"
                            >
                              <div className="flex items-center justify-between gap-2 min-w-0">
                                <div className="flex items-center gap-2 min-w-0 flex-1">
                                  <span className="px-2 py-0.5 rounded-md bg-cyan-500/15 border border-cyan-500/30 text-[10px] font-mono font-medium text-cyan-300 flex-shrink-0 whitespace-nowrap">
                                    {tc.name === 'write_file' ? 'Write File'
                                      : tc.name === 'read_file' ? 'Read File'
                                      : tc.name === 'replace_in_file' ? 'Edit File'
                                      : (tc.name as string) === 'list_files' ? 'List Files'
                                      : (tc.name as string) === 'delete_file' ? 'Delete File'
                                      : 'Execute'}
                                  </span>
                                  <span className="text-zinc-200 font-mono text-xs truncate min-w-0" title={tc.parameters.path || tc.parameters.command}>
                                    {tc.parameters.path || tc.parameters.command || activeProjectPath}
                                  </span>
                                </div>
                                <span className={`flex items-center gap-1 text-[10px] flex-shrink-0 whitespace-nowrap px-2 py-0.5 rounded-full font-sans font-medium border ${
                                  tc.status === 'failed'
                                    ? 'text-rose-400 bg-rose-500/10 border-rose-500/25'
                                    : 'text-emerald-400 bg-emerald-500/10 border-emerald-500/25'
                                }`}>
                                  <CheckCircle2 className={`w-3 h-3 flex-shrink-0 ${tc.status === 'failed' ? 'text-rose-400' : 'text-emerald-400'}`} />
                                  <span>{tc.status}</span>
                                </span>
                              </div>
                              {(tc.output || tc.error) && (
                                <div className={`mt-2 p-2.5 bg-[#050608] border border-white/[0.06] rounded-lg text-[10px] whitespace-pre-wrap break-all max-h-36 overflow-y-auto leading-relaxed font-mono ${
                                  tc.status === 'failed' ? 'text-rose-300' : 'text-emerald-300'
                                }`}>
                                  {tc.error || tc.output}
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      )}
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

        {/* 4. Bottom Input Box with Floating Glass Design */}
        <div className="p-3 bg-[#0a0b10] border-t border-white/[0.08] flex-shrink-0 relative">
          {/* Add Context Popover */}
          {isAddContextOpen && (
            <>
              <div className="fixed inset-0 z-30" onClick={() => setIsAddContextOpen(false)} />
              <div className="absolute bottom-full left-3 mb-2 w-48 bg-[#12131a] border border-white/[0.1] rounded-2xl shadow-2xl py-1.5 z-40 text-xs text-zinc-300 space-y-0.5 backdrop-blur-xl animate-in fade-in zoom-in-95 duration-100">
                <div className="px-3 py-1 text-[10px] uppercase font-mono text-zinc-500 tracking-wider">Add Context</div>
                <button
                  onClick={() => {
                    setIsQuickFileFinderOpen(true);
                    setIsAddContextOpen(false);
                  }}
                  className="w-full text-left px-3 py-1.5 hover:bg-white/[0.06] flex items-center gap-2.5 transition-colors"
                >
                  <Paperclip className="w-3.5 h-3.5 text-cyan-400" />
                  <span>Files</span>
                </button>
                <button
                  onClick={() => {
                    setCoderViewMode('files');
                    setIsAddContextOpen(false);
                  }}
                  className="w-full text-left px-3 py-1.5 hover:bg-white/[0.06] flex items-center gap-2.5 transition-colors"
                >
                  <Folder className="w-3.5 h-3.5 text-amber-400" />
                  <span>Folder</span>
                </button>
                <button
                  onClick={() => {
                    setCoderInput(coderInput + ' @workspace ');
                    setIsAddContextOpen(false);
                  }}
                  className="w-full text-left px-3 py-1.5 hover:bg-white/[0.06] flex items-center gap-2.5 transition-colors"
                >
                  <AtSign className="w-3.5 h-3.5 text-purple-400" />
                  <span>Mentions</span>
                </button>
                <button
                  onClick={() => {
                    setCoderInput(coderInput + ' /plan ');
                    setIsAddContextOpen(false);
                  }}
                  className="w-full text-left px-3 py-1.5 hover:bg-white/[0.06] flex items-center gap-2.5 transition-colors"
                >
                  <Play className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Actions</span>
                </button>
                <button
                  onClick={() => {
                    setCoderViewMode('preview');
                    setIsAddContextOpen(false);
                  }}
                  className="w-full text-left px-3 py-1.5 hover:bg-white/[0.06] flex items-center gap-2.5 transition-colors"
                >
                  <Globe className="w-3.5 h-3.5 text-cyan-400" />
                  <span>Browser</span>
                </button>
              </div>
            </>
          )}

          <div className="rounded-2xl border border-white/[0.1] bg-[#12131a]/95 focus-within:border-cyan-500/70 focus-within:ring-1 focus-within:ring-cyan-500/30 transition-all p-3 shadow-2xl backdrop-blur-xl">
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
              className="w-full bg-transparent text-xs text-white placeholder-zinc-500 resize-none focus:outline-none font-sans leading-relaxed"
            />

            <div className="flex items-center justify-between pt-1">
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setIsAddContextOpen(!isAddContextOpen)}
                  className="p-1.5 hover:bg-white/[0.06] rounded-lg text-zinc-400 hover:text-white transition-colors"
                  title="Add Context"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>

              <div className="flex items-center gap-2">
                {coderIsStreaming ? (
                  <button
                    onClick={() => abortControllerRef.current?.abort()}
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-rose-600 hover:bg-rose-500 text-white rounded-lg text-xs font-medium transition-colors shadow-sm shadow-rose-500/20"
                  >
                    <Square className="w-3 h-3 fill-current" />
                    <span>Stop</span>
                  </button>
                ) : (
                  <button
                    onClick={handleSend}
                    disabled={!coderInput.trim() || coderStatus !== 'idle'}
                    className={`w-7 h-7 rounded-full flex items-center justify-center transition-all ${
                      coderInput.trim() && coderStatus === 'idle'
                        ? 'bg-cyan-500 hover:bg-cyan-400 text-zinc-950 font-bold shadow-md shadow-cyan-500/30 cursor-pointer hover:scale-105 active:scale-95'
                        : 'bg-zinc-800 text-zinc-600 cursor-default'
                    }`}
                    title="Send instruction to Coding Agent"
                  >
                    <Send className="w-3.5 h-3.5" />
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
