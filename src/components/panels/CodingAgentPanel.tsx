import React, { useRef, useEffect, useState } from 'react';
import { 
  Bot, 
  Send, 
  Terminal, 
  FileCode, 
  Square, 
  CheckCircle2, 
  AlertTriangle, 
  History, 
  Trash2, 
  Plus, 
  Cpu,
  Layers,
  Sparkles,
  ShieldAlert,
  Play
} from 'lucide-react';
import { useWorkspaceStore } from '../../stores/workspaceStore';
import { MarkdownMessage } from '../chat/MarkdownMessage';
import { EnhancedModelSelector } from '../chat/EnhancedModelSelector';
import { ConversationHistoryDrawer } from '../chat/ConversationHistoryDrawer';
import { PermissionGateModal } from '../chat/PermissionGateModal';
import { AIProvider, ToolCallItem } from '../../types';
import { LLMClientService } from '../../services/llmClientService';
import { DualAgentRuntime, PendingToolApproval } from '../../services/dualAgentRuntime';

export const CodingAgentPanel: React.FC = () => {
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
    clearCoderMessages,
    coderStatus,
    setCoderStatus,
    coderIsStreaming,
    setCoderIsStreaming,
    coderSessions,
    activeCoderSessionId,
    switchCoderSession,
    createCoderSession,
    deleteCoderSession,
    activeProjectPath,
    updateSharedContext,
    sharedContext,
    apiKeys,
    setIsSettingsOpen,
  } = useWorkspaceStore();

  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [pendingApproval, setPendingApproval] = useState<PendingToolApproval | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [coderMessages, coderStatus, coderIsStreaming, pendingApproval]);

  const handleSend = async () => {
    if (!coderInput.trim()) return;

    const userText = coderInput;
    setCoderInput('');

    // Add user message
    addCoderMessage({
      sender: 'user',
      content: userText,
      modelUsed: coderModel,
      providerUsed: coderProvider,
    });

    // Record into Shared Context Distinction Engine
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
        content: `### 🔑 API Key Required for ${coderProvider.toUpperCase()}\n\nYou haven't configured an API key for **${coderProvider.toUpperCase()}** yet.\n\nDual AI Workspace communicates directly with your provider account with zero proxy markup. Click **Settings** to add your key for \`${coderModel}\`.\n\n*Tip: You can use Claude 3.7 on the left and GPT-4o on the right by providing keys for both.*`,
        modelUsed: coderModel,
        providerUsed: coderProvider,
      });
      return;
    }

    setCoderStatus('planning');
    abortControllerRef.current = new AbortController();

    // Prepare system prompt with Cline-compatible tool specifications
    const systemPrompt = DualAgentRuntime.getAgentSystemPrompt({
      projectName: sharedContext.projectName,
      rootPath: activeProjectPath,
      techStack: sharedContext.techStack,
    });

    // History
    const historyMessages = coderMessages.slice(-6).map((m) => ({
      role: m.sender === 'user' ? ('user' as const) : ('assistant' as const),
      content: m.content,
    }));
    historyMessages.push({ role: 'user', content: userText });

    // Add initial assistant streaming placeholder
    addCoderMessage({
      sender: 'assistant',
      content: '',
      modelUsed: coderModel,
      providerUsed: coderProvider,
      isStreaming: true,
      toolCalls: [],
    });

    setCoderIsStreaming(true);
    setCoderStatus('writing_code');

    updateSharedContext({
      currentExecutionStatus: 'writing_code',
      lastActionSummary: `Coding agent executing task: "${userText.slice(0, 50)}"`,
    });

    let accumulatedText = '';
    const executedTools: ToolCallItem[] = [];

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
        },
        onComplete: async (fullText) => {
          // Parse potential tool calls from completed output
          const parsedTools = DualAgentRuntime.parseToolCalls(fullText);

          if (parsedTools.length > 0) {
            setCoderStatus('executing_command');

            for (const tool of parsedTools) {
              const toolItem: ToolCallItem = {
                id: `tc-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
                name: tool.name as any,
                parameters: tool.parameters,
                status: 'running',
                requiresConfirmation: false,
              };
              executedTools.push(toolItem);

              // Execute tool with permission gate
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

              toolItem.status = toolResult.success ? 'completed' : 'failed';
              toolItem.output = toolResult.output;
              toolItem.error = toolResult.error;

              // Update shared context with file / terminal outputs
              if (tool.name === 'write_file' || tool.name === 'replace_in_file') {
                updateSharedContext({
                  filesTouched: [
                    ...sharedContext.filesTouched,
                    {
                      path: tool.parameters.path,
                      changeType: tool.name === 'write_file' ? 'created' : 'modified',
                      timestamp: Date.now(),
                      summary: `Autonomous agent updated ${tool.parameters.path}`,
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
            updateLastCoderMessage(accumulatedText + '\n\n*(Execution stopped by user)*', false);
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

  const handleStopStream = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    setCoderIsStreaming(false);
    setCoderStatus('idle');
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const activeSession = coderSessions.find((s) => s.id === activeCoderSessionId);

  return (
    <div className="flex flex-col h-full bg-[#0d1117] border-r border-[#21262d] relative overflow-hidden">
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

          <div className="w-6 h-6 rounded bg-blue-900/60 border border-blue-600/60 flex items-center justify-center">
            <Bot className="w-3.5 h-3.5 text-blue-400" />
          </div>

          <div>
            <div className="flex items-center gap-1.5">
              <h2 className="text-xs font-semibold text-white tracking-tight">
                Coding Agent
              </h2>
              <span className="text-[10px] px-1 py-0.2 rounded bg-blue-950 text-blue-300 font-mono border border-blue-800">
                CLINE-COMPATIBLE RUNTIME
              </span>
            </div>
            <div className="flex items-center gap-1 text-[10px] text-[#8b949e] font-mono">
              <span className={`w-1.5 h-1.5 rounded-full ${
                coderStatus === 'idle' ? 'bg-emerald-500' : 'bg-amber-400 animate-pulse'
              }`} />
              <span className="capitalize">{coderStatus.replace('_', ' ')}</span>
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
          <EnhancedModelSelector
            currentModelId={coderModel}
            currentProvider={coderProvider}
            onSelectModel={(modelId, provider) => {
              setCoderModel(modelId);
              setCoderProvider(provider);
            }}
            targetPanel="coding_agent"
          />

          <button
            onClick={createCoderSession}
            title="New Coding Thread"
            className="p-1 hover:bg-[#21262d] rounded text-[#8b949e] hover:text-blue-400 transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Conversation History Area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {coderMessages.map((msg) => (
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
                  <Bot className="w-3 h-3 text-blue-400" />
                  <span className="text-blue-400 font-medium">Coding Agent</span>
                  {msg.modelUsed && (
                    <span className="text-[10px] text-[#6e7681]">({msg.modelUsed})</span>
                  )}
                </>
              )}
            </div>

            <div
              className={`max-w-[94%] rounded-lg px-3.5 py-2.5 text-xs leading-relaxed ${
                msg.sender === 'user'
                  ? 'bg-blue-600 text-white font-sans rounded-tr-none shadow-sm whitespace-pre-wrap'
                  : 'bg-[#161b22] border border-[#30363d] text-[#c9d1d9] rounded-tl-none font-sans'
              }`}
            >
              {msg.sender === 'user' ? (
                msg.content
              ) : (
                <MarkdownMessage content={msg.content} isStreaming={msg.isStreaming} />
              )}

              {/* Tool Execution Cards */}
              {msg.toolCalls && msg.toolCalls.length > 0 && (
                <div className="mt-3 space-y-2 border-t border-[#30363d] pt-2">
                  <div className="text-[10px] font-mono uppercase text-[#8b949e] flex items-center gap-1">
                    <Terminal className="w-3 h-3 text-blue-400" />
                    <span>Real Desktop Tools Executed</span>
                  </div>
                  {msg.toolCalls.map((tc) => (
                    <div
                      key={tc.id}
                      className="bg-[#0d1117] border border-[#30363d] rounded p-2.5 font-mono text-[11px] space-y-1"
                    >
                      <div className="flex items-center justify-between text-[#8b949e]">
                        <span className="text-blue-300 font-semibold uppercase text-[10px]">
                          {tc.name}
                        </span>
                        <span className={`flex items-center gap-1 text-[10px] ${
                          tc.status === 'completed' ? 'text-emerald-400' : 'text-rose-400'
                        }`}>
                          {tc.status === 'completed' ? (
                            <>
                              <CheckCircle2 className="w-3 h-3" /> success
                            </>
                          ) : (
                            <>
                              <AlertTriangle className="w-3 h-3" /> failed
                            </>
                          )}
                        </span>
                      </div>
                      <div className="text-[#8b949e] text-[10px] break-all bg-[#161b22] p-1 rounded border border-[#30363d]/40">
                        {JSON.stringify(tc.parameters)}
                      </div>
                      {tc.output && (
                        <div className="p-1.5 bg-[#161b22] border border-[#30363d]/60 rounded text-emerald-300 text-[10px] max-h-32 overflow-y-auto whitespace-pre-wrap">
                          {tc.output}
                        </div>
                      )}
                      {tc.error && (
                        <div className="p-1.5 bg-rose-950/40 border border-rose-800/60 rounded text-rose-300 text-[10px] max-h-32 overflow-y-auto whitespace-pre-wrap">
                          {tc.error}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        ))}

        {/* Live Status indicator when agent is working */}
        {coderStatus !== 'idle' && !coderIsStreaming && (
          <div className="flex items-center gap-2 p-2.5 bg-[#161b22] border border-blue-500/40 rounded-lg text-xs font-mono text-blue-300 animate-pulse">
            <Cpu className="w-4 h-4 animate-spin text-blue-400" />
            <span>Agent working: {coderStatus.replace('_', ' ')}...</span>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Independent Bottom Message Input */}
      <div className="p-3 bg-[#161b22] border-t border-[#21262d] flex-shrink-0">
        <div className="relative rounded-lg border border-[#30363d] bg-[#0d1117] focus-within:border-blue-500 transition-colors">
          <textarea
            ref={textareaRef}
            rows={3}
            value={coderInput}
            onChange={(e) => setCoderInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Instruct the Coding Agent to inspect files, edit code, or run build commands..."
            className="w-full bg-transparent p-2.5 text-xs text-[#e6edf3] placeholder-[#6e7681] resize-none focus:outline-none font-sans"
          />

          <div className="px-2.5 py-1.5 border-t border-[#21262d] flex items-center justify-between text-xs">
            <div className="flex items-center gap-2 text-[#8b949e] text-[11px] font-mono">
              <span className="flex items-center gap-1 text-blue-400">
                <FileCode className="w-3 h-3" /> Real Filesystem
              </span>
              <span>•</span>
              <span className="flex items-center gap-1 text-amber-400">
                <Terminal className="w-3 h-3" /> Real Terminal
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              {coderIsStreaming ? (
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
                  disabled={!coderInput.trim() || coderStatus !== 'idle'}
                  className="flex items-center gap-1.5 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 disabled:pointer-events-none text-white px-3 py-1 rounded text-xs font-medium transition-colors shadow-sm"
                >
                  <span>Execute</span>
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
        panelType="coding_agent"
        sessions={coderSessions}
        activeSessionId={activeCoderSessionId}
        onSelectSession={switchCoderSession}
        onCreateSession={createCoderSession}
        onDeleteSession={deleteCoderSession}
      />

      {/* Permission Gate Modal for Destructive Operations */}
      <PermissionGateModal
        pendingApproval={pendingApproval}
        onApprove={() => pendingApproval?.resolve(true)}
        onReject={() => pendingApproval?.resolve(false)}
      />
    </div>
  );
};
