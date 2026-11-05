import React, { useRef, useEffect, useState } from 'react';
import { 
  Code2, 
  Plus, 
  History, 
  Terminal, 
  FolderTree, 
  FileCode, 
  Globe, 
  Send, 
  Square, 
  Cpu, 
  RotateCw, 
  Copy, 
  Check, 
  CheckCircle2, 
  Sparkles,
  Layers,
  ChevronDown,
  AlertTriangle
} from 'lucide-react';
import { useWorkspaceStore, CoderViewMode } from '../../stores/workspaceStore';
import { LLMClientService } from '../../services/llmClientService';
import { DualAgentRuntime, PendingToolApproval } from '../../services/dualAgentRuntime';
import { EnhancedModelSelector } from '../chat/EnhancedModelSelector';
import { MarkdownMessage } from '../chat/MarkdownMessage';
import { PermissionGateModal } from '../chat/PermissionGateModal';
import { CodeEditorView } from '../workspace/CodeEditorView';
import { ProjectExplorerView } from '../workspace/ProjectExplorerView';
import { TerminalView } from '../workspace/TerminalView';
import { AppPreviewView } from '../workspace/AppPreviewView';

interface CodingAgentWorkspaceProps {
  onToggleHistory: () => void;
}

export const CodingAgentWorkspace: React.FC<CodingAgentWorkspaceProps> = ({
  onToggleHistory,
}) => {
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
    createCoderSession,
    activeProjectPath,
    updateSharedContext,
    sharedContext,
    apiKeys,
    models,
    coderViewMode,
    setCoderViewMode,
    openFileInEditor,
  } = useWorkspaceStore();

  const [pendingApproval, setPendingApproval] = useState<PendingToolApproval | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [coderMessages, coderStatus, coderIsStreaming]);

  const handleSend = async () => {
    if (!coderInput.trim()) return;

    const userText = coderInput;
    setCoderInput('');

    // Ensure we switch to chat mode to view the execution
    if (coderViewMode !== 'chat') {
      setCoderViewMode('chat');
    }

    // 1. Add user message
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
        content: `**API Key Required for ${coderProvider.toUpperCase()}**\n\nPlease add your API key for **${coderProvider.toUpperCase()}** in **Settings** (top-right gear icon) to execute coding agent requests.`,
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
                      summary: `Coding Agent updated ${tool.parameters.path}`,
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

  const getStatusBadge = () => {
    switch (coderStatus) {
      case 'planning':
        return <span className="text-[11px] text-amber-400 flex items-center gap-1 font-mono">● Planning...</span>;
      case 'reading_files':
        return <span className="text-[11px] text-cyan-400 flex items-center gap-1 font-mono">● Reading files...</span>;
      case 'writing_code':
        return <span className="text-[11px] text-blue-400 flex items-center gap-1 font-mono">● Writing code...</span>;
      case 'executing_command':
        return <span className="text-[11px] text-purple-400 flex items-center gap-1 font-mono">● Executing command...</span>;
      default:
        return <span className="text-[11px] text-emerald-400 flex items-center gap-1 font-mono">● Ready</span>;
    }
  };

  return (
    <div className="flex flex-col h-full bg-[#0d1117] text-[#c9d1d9] overflow-hidden select-none font-sans relative">
      {/* ============================================================== */}
      {/* 1. PANEL HEADER & WORKSPACE TOOL TABS                          */}
      {/* ============================================================== */}
      <div className="h-11 px-3 bg-[#161b22] border-b border-[#30363d] flex items-center justify-between flex-shrink-0 select-none">
        {/* Panel Title & Status */}
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded bg-blue-600/20 border border-blue-500/40 flex items-center justify-center text-blue-400">
            <Code2 className="w-3.5 h-3.5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-semibold text-white text-xs">Coding Agent</span>
              {getStatusBadge()}
            </div>
          </div>
        </div>

        {/* View Switcher Tabs: Chat, Files, Editor, Terminal, Preview */}
        <div className="flex items-center gap-1 bg-[#0d1117] p-0.5 rounded-lg border border-[#30363d]">
          <button
            onClick={() => setCoderViewMode('chat')}
            className={`flex items-center gap-1 px-2.5 py-1 rounded text-xs transition-colors ${
              coderViewMode === 'chat'
                ? 'bg-[#21262d] text-white font-medium shadow-sm'
                : 'text-[#8b949e] hover:text-[#c9d1d9]'
            }`}
            title="Chat &amp; Autonomous Agent"
          >
            <Sparkles className="w-3 h-3" />
            <span>Chat</span>
          </button>
          <button
            onClick={() => setCoderViewMode('files')}
            className={`flex items-center gap-1 px-2 py-1 rounded text-xs transition-colors ${
              coderViewMode === 'files'
                ? 'bg-[#21262d] text-white font-medium shadow-sm'
                : 'text-[#8b949e] hover:text-[#c9d1d9]'
            }`}
            title="Project Explorer"
          >
            <FolderTree className="w-3 h-3" />
            <span>Files</span>
          </button>
          <button
            onClick={() => setCoderViewMode('editor')}
            className={`flex items-center gap-1 px-2 py-1 rounded text-xs transition-colors ${
              coderViewMode === 'editor'
                ? 'bg-[#21262d] text-white font-medium shadow-sm'
                : 'text-[#8b949e] hover:text-[#c9d1d9]'
            }`}
            title="Code Editor"
          >
            <FileCode className="w-3 h-3" />
            <span>Editor</span>
          </button>
          <button
            onClick={() => setCoderViewMode('terminal')}
            className={`flex items-center gap-1 px-2 py-1 rounded text-xs transition-colors ${
              coderViewMode === 'terminal'
                ? 'bg-[#21262d] text-white font-medium shadow-sm'
                : 'text-[#8b949e] hover:text-[#c9d1d9]'
            }`}
            title="Integrated Terminal"
          >
            <Terminal className="w-3 h-3" />
            <span>Terminal</span>
          </button>
          <button
            onClick={() => setCoderViewMode('preview')}
            className={`flex items-center gap-1 px-2 py-1 rounded text-xs transition-colors ${
              coderViewMode === 'preview'
                ? 'bg-[#21262d] text-white font-medium shadow-sm'
                : 'text-[#8b949e] hover:text-[#c9d1d9]'
            }`}
            title="Live Web Preview"
          >
            <Globe className="w-3 h-3" />
            <span>Preview</span>
          </button>
        </div>

        {/* Panel Action Controls: New Chat & History */}
        <div className="flex items-center gap-1">
          <button
            onClick={createCoderSession}
            className="p-1.5 hover:bg-[#21262d] rounded text-[#8b949e] hover:text-white transition-colors"
            title="New Coding Session"
          >
            <Plus className="w-4 h-4" />
          </button>
          <button
            onClick={onToggleHistory}
            className="p-1.5 hover:bg-[#21262d] rounded text-[#8b949e] hover:text-white transition-colors"
            title="Coding Conversation History"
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

        <span className="text-[10px] text-[#8b949e] font-mono">BYOK Autonomous Agent</span>
      </div>

      {/* ============================================================== */}
      {/* 3. MAIN WORKSPACE CONTENT AREA                                  */}
      {/* ============================================================== */}
      <div className="flex-1 overflow-hidden relative">
        {coderViewMode === 'chat' && (
          <div className="h-full overflow-y-auto p-4 space-y-4">
            {coderMessages.map((msg) => (
              <div key={msg.id} className="space-y-2">
                {msg.sender === 'user' ? (
                  /* User Message Box */
                  <div className="bg-[#161b22] border border-[#30363d] rounded-xl p-3 text-xs text-white leading-relaxed font-sans shadow-sm">
                    {msg.content}
                  </div>
                ) : (
                  /* Assistant Agent Message */
                  <div className="bg-[#0d1117] border border-[#21262d] rounded-xl p-3 space-y-2.5 text-xs text-[#c9d1d9] leading-relaxed shadow-sm">
                    <MarkdownMessage content={msg.content} />

                    {/* Tool Calls Execution Badges */}
                    {msg.toolCalls && msg.toolCalls.length > 0 && (
                      <div className="space-y-1.5 pt-2 border-t border-[#21262d]">
                        {msg.toolCalls.map((tc) => (
                          <div
                            key={tc.id}
                            className="bg-[#161b22] border border-[#30363d] rounded-lg p-2 font-mono text-[11px] text-[#8b949e]"
                          >
                            <div className="flex items-center justify-between">
                              <span className="text-blue-400 font-semibold">{tc.name}</span>
                              <span className="text-emerald-400 flex items-center gap-1 text-[10px]">
                                <CheckCircle2 className="w-3 h-3" /> completed
                              </span>
                            </div>
                            <div className="text-[10px] text-[#8b949e] mt-1 break-all">
                              {JSON.stringify(tc.parameters)}
                            </div>
                            {tc.output && (
                              <div className="mt-1 p-1 bg-[#0d1117] rounded text-emerald-300 text-[10px]">
                                {tc.output}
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

            {coderStatus !== 'idle' && !coderIsStreaming && (
              <div className="flex items-center gap-2 p-3 bg-[#161b22] border border-blue-500/40 rounded-xl text-xs font-mono text-blue-300 animate-pulse">
                <Cpu className="w-4 h-4 animate-spin text-blue-400" />
                <span>Coding agent processing: {coderStatus.replace('_', ' ')}...</span>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>
        )}

        {coderViewMode === 'files' && <ProjectExplorerView />}
        {coderViewMode === 'editor' && <CodeEditorView />}
        {coderViewMode === 'terminal' && <TerminalView />}
        {coderViewMode === 'preview' && <AppPreviewView />}
      </div>

      {/* ============================================================== */}
      {/* 4. INDEPENDENT MESSAGE INPUT BOX (ALWAYS AT BOTTOM)            */}
      {/* ============================================================== */}
      <div className="p-3 bg-[#161b22] border-t border-[#30363d] flex-shrink-0 relative">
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
            placeholder="Ask coding agent to inspect, build, edit, or test files... (@ to reference files, / for actions)"
            className="w-full bg-transparent text-xs text-white placeholder-[#8b949e] resize-none focus:outline-none font-sans"
          />

          <div className="flex items-center justify-between pt-1">
            <div className="flex items-center gap-1.5 text-[11px] text-[#8b949e]">
              <button
                onClick={() => setCoderInput(coderInput + ' @workspace ')}
                className="px-1.5 py-0.5 rounded bg-[#161b22] hover:bg-[#21262d] text-[#c9d1d9] font-mono"
              >
                @workspace
              </button>
              <button
                onClick={() => setCoderInput(coderInput + ' @terminal ')}
                className="px-1.5 py-0.5 rounded bg-[#161b22] hover:bg-[#21262d] text-[#c9d1d9] font-mono"
              >
                @terminal
              </button>
              <button
                onClick={() => setCoderInput(coderInput + ' /plan ')}
                className="px-1.5 py-0.5 rounded bg-[#161b22] hover:bg-[#21262d] text-[#c9d1d9] font-mono"
              >
                /plan
              </button>
            </div>

            <div className="flex items-center gap-2">
              {coderIsStreaming ? (
                <button
                  onClick={() => abortControllerRef.current?.abort()}
                  className="flex items-center gap-1 px-3 py-1 bg-rose-600 hover:bg-rose-500 text-white rounded-lg text-xs font-medium transition-colors shadow-sm"
                  title="Stop Generation"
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
                  title="Send to Coding Agent"
                >
                  <span>Send</span>
                  <Send className="w-3 h-3" />
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Destructive Permission Approval Gate Modal */}
      <PermissionGateModal
        pendingApproval={pendingApproval}
        onApprove={() => pendingApproval?.resolve(true)}
        onReject={() => pendingApproval?.resolve(false)}
      />
    </div>
  );
};
