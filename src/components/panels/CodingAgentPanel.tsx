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
  Sparkles
} from 'lucide-react';
import { useWorkspaceStore } from '../../stores/workspaceStore';
import { MarkdownMessage } from '../chat/MarkdownMessage';
import { EnhancedModelSelector } from '../chat/EnhancedModelSelector';
import { ConversationHistoryDrawer } from '../chat/ConversationHistoryDrawer';
import { AIProvider } from '../../types';
import { LLMClientService } from '../../services/llmClientService';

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

    // Add user message
    addCoderMessage({
      sender: 'user',
      content: userText,
      modelUsed: coderModel,
      providerUsed: coderProvider,
    });

    const apiKey = apiKeys[coderProvider];

    if (!apiKey || !apiKey.trim()) {
      addCoderMessage({
        sender: 'assistant',
        content: `### 🔑 API Key Required for ${coderProvider.toUpperCase()}\n\nYou haven't configured an API key for **${coderProvider.toUpperCase()}** yet.\n\nDual AI Workspace uses **BYOK (Bring Your Own Key)** with direct, secure provider communication. Click **Settings** to add your key for \`${coderModel}\`.\n\n*Tip: You can also choose **OpenRouter** in the model dropdown to use multiple model providers with one key.*`,
        modelUsed: coderModel,
        providerUsed: coderProvider,
      });
      return;
    }

    setCoderStatus('planning');
    abortControllerRef.current = new AbortController();

    // Prepare system prompt with workspace context
    const systemPrompt = `You are the Autonomous AI Coding Agent in Dual AI Workspace.
Project Name: ${sharedContext.projectName}
Workspace Path: ${activeProjectPath}
Tech Stack: ${sharedContext.techStack.join(', ')}

Your role:
- Understand project structure and requirements.
- Provide clean, robust implementation code and architecture steps.
- Explain files modified and features created.
- Always output clean Markdown with syntax-highlighted code blocks.`;

    // Prepare messages history
    const historyMessages = coderMessages.slice(-6).map((m) => ({
      role: m.sender === 'user' ? ('user' as const) : ('assistant' as const),
      content: m.content,
    }));
    historyMessages.push({ role: 'user', content: userText });

    // Add placeholder assistant message
    addCoderMessage({
      sender: 'assistant',
      content: '',
      modelUsed: coderModel,
      providerUsed: coderProvider,
      isStreaming: true,
    });

    setCoderIsStreaming(true);
    setCoderStatus('writing_code');

    // Update shared context
    updateSharedContext({
      currentExecutionStatus: 'writing_code',
      lastActionSummary: `Coding agent executing task: "${userText.slice(0, 50)}"`,
    });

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
        },
        onComplete: (fullText) => {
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
                RUNTIME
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
                    <span>Tools Executed</span>
                  </div>
                  {msg.toolCalls.map((tc) => (
                    <div
                      key={tc.id}
                      className="bg-[#0d1117] border border-[#30363d] rounded p-2 font-mono text-[11px]"
                    >
                      <div className="flex items-center justify-between text-[#8b949e]">
                        <span className="text-blue-300 font-semibold">{tc.name}</span>
                        <span className="flex items-center gap-1 text-emerald-400 text-[10px]">
                          <CheckCircle2 className="w-3 h-3" /> completed
                        </span>
                      </div>
                      <div className="text-[#8b949e] text-[10px] mt-1 break-all">
                        {JSON.stringify(tc.parameters)}
                      </div>
                      {tc.output && (
                        <div className="mt-1.5 p-1 bg-[#161b22] border border-[#30363d]/60 rounded text-emerald-300 text-[10px]">
                          {tc.output}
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
            placeholder="Instruct the Coding Agent (e.g., 'Refactor components' or 'Build and test')..."
            className="w-full bg-transparent p-2.5 text-xs text-[#e6edf3] placeholder-[#6e7681] resize-none focus:outline-none font-sans"
          />

          <div className="px-2.5 py-1.5 border-t border-[#21262d] flex items-center justify-between text-xs">
            <div className="flex items-center gap-2 text-[#8b949e] text-[11px] font-mono">
              <span className="flex items-center gap-1">
                <FileCode className="w-3 h-3 text-blue-400" /> Filesystem
              </span>
              <span>•</span>
              <span className="flex items-center gap-1">
                <Terminal className="w-3 h-3 text-amber-400" /> Terminal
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
    </div>
  );
};
