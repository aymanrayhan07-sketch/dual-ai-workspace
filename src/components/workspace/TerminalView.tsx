import React, { useState, useRef, useEffect } from 'react';
import { 
  Terminal as TerminalIcon, 
  Play, 
  Square, 
  Trash2, 
  ChevronRight, 
  CheckCircle2, 
  AlertCircle 
} from 'lucide-react';
import { useWorkspaceStore } from '../../stores/workspaceStore';
import { DesktopBridgeService } from '../../services/desktopBridgeService';

export const TerminalView: React.FC = () => {
  const { activeProjectPath } = useWorkspaceStore();
  const [commandInput, setCommandInput] = useState('');
  const [terminalLogs, setTerminalLogs] = useState<Array<{
    id: string;
    command: string;
    output: string;
    status: 'running' | 'success' | 'failed';
    timestamp: number;
  }>>([]);
  const [isRunning, setIsRunning] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [terminalLogs, isRunning]);

  const handleRunCommand = async (cmdToRun?: string) => {
    const cmd = (cmdToRun || commandInput).trim();
    if (!cmd) return;

    setCommandInput('');
    const logId = `cmd-${Date.now()}`;
    const newEntry = {
      id: logId,
      command: cmd,
      output: `PS ${activeProjectPath}> ${cmd}\n`,
      status: 'running' as const,
      timestamp: Date.now(),
    };

    setTerminalLogs(prev => [...prev, newEntry]);
    setIsRunning(true);

    try {
      const res = await DesktopBridgeService.executeTerminal(
        cmd,
        activeProjectPath,
        (chunk) => {
          setTerminalLogs(prev =>
            prev.map(item =>
              item.id === logId ? { ...item, output: item.output + chunk } : item
            )
          );
        },
        (errChunk) => {
          setTerminalLogs(prev =>
            prev.map(item =>
              item.id === logId ? { ...item, output: item.output + '\n' + errChunk } : item
            )
          );
        }
      );

      setTerminalLogs(prev =>
        prev.map(item =>
          item.id === logId
            ? {
                ...item,
                status: res.success ? 'success' : 'failed',
                output: item.output + (res.stdout || '') + (res.stderr ? '\n' + res.stderr : ''),
              }
            : item
        )
      );
    } catch (err: any) {
      setTerminalLogs(prev =>
        prev.map(item =>
          item.id === logId
            ? {
                ...item,
                status: 'failed',
                output: item.output + `\nExecution error: ${err.message}`,
              }
            : item
        )
      );
    } finally {
      setIsRunning(false);
    }
  };

  return (
    <div className="flex-1 flex flex-col h-full bg-[#0a0c10] text-[#c9d1d9] font-mono text-xs overflow-hidden select-text">
      {/* 1. Terminal Toolbar */}
      <div className="h-9 px-3 bg-[#161b22] border-b border-[#30363d] flex items-center justify-between text-xs font-medium text-white flex-shrink-0 select-none">
        <div className="flex items-center gap-2">
          <TerminalIcon className="w-4 h-4 text-emerald-400" />
          <span className="font-semibold text-white">Integrated Terminal</span>
          <span className="text-[10px] text-[#8b949e] font-mono truncate max-w-[200px]">({activeProjectPath})</span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            onClick={() => handleRunCommand('npm run build:vite')}
            className="px-2 py-0.5 bg-[#21262d] hover:bg-[#30363d] rounded text-[10px] text-[#c9d1d9] hover:text-white transition-colors"
          >
            build:vite
          </button>
          <button
            onClick={() => handleRunCommand('git status')}
            className="px-2 py-0.5 bg-[#21262d] hover:bg-[#30363d] rounded text-[10px] text-[#c9d1d9] hover:text-white transition-colors"
          >
            git status
          </button>
          <button
            onClick={() => setTerminalLogs([])}
            className="p-1 hover:bg-[#21262d] rounded text-[#8b949e] hover:text-white transition-colors"
            title="Clear terminal"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* 2. Output Stream */}
      <div className="flex-1 overflow-y-auto p-3 space-y-3 font-mono leading-relaxed select-text">
        {terminalLogs.length === 0 && (
          <div className="h-full flex flex-col items-center justify-center text-center text-[#8b949e] text-xs font-sans space-y-1">
            <TerminalIcon className="w-6 h-6 text-[#30363d] mb-1" />
            <p className="text-zinc-300 font-medium">Workspace Terminal Ready</p>
            <p className="text-[11px]">Run commands in {activeProjectPath} using the input below.</p>
          </div>
        )}
        {terminalLogs.map((log) => (
          <div key={log.id} className="space-y-1">
            <div className="flex items-center gap-1.5 text-blue-400 font-semibold select-none">
              <ChevronRight className="w-3.5 h-3.5 flex-shrink-0" />
              <span className="text-white">{log.command}</span>
              {log.status === 'running' && (
                <span className="text-[10px] text-amber-400 animate-pulse ml-2">● running...</span>
              )}
              {log.status === 'success' && (
                <span className="text-[10px] text-emerald-400 flex items-center gap-1 ml-2 font-normal">
                  <CheckCircle2 className="w-3 h-3" /> exit 0
                </span>
              )}
              {log.status === 'failed' && (
                <span className="text-[10px] text-rose-400 flex items-center gap-1 ml-2 font-normal">
                  <AlertCircle className="w-3 h-3" /> exit error
                </span>
              )}
            </div>
            <pre className="text-[11px] text-[#8b949e] whitespace-pre-wrap pl-4 font-mono select-text">
              {log.output}
            </pre>
          </div>
        ))}
        <div ref={bottomRef} />
      </div>

      {/* 3. Terminal Prompt */}
      <div className="h-10 px-3 bg-[#161b22] border-t border-[#30363d] flex items-center gap-2 flex-shrink-0 select-none">
        <span className="text-blue-400 text-xs font-mono font-bold">PS &gt;</span>
        <input
          type="text"
          value={commandInput}
          onChange={(e) => setCommandInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') handleRunCommand();
          }}
          disabled={isRunning}
          placeholder={isRunning ? 'Process executing...' : 'Type PowerShell or npm command (e.g. npm test, dir)...'}
          className="flex-1 bg-transparent text-xs text-white placeholder-[#484f58] focus:outline-none font-mono"
        />
        {isRunning ? (
          <button
            onClick={() => setIsRunning(false)}
            className="flex items-center gap-1 px-2.5 py-1 bg-rose-600 hover:bg-rose-500 text-white rounded text-[11px] transition-colors"
          >
            <Square className="w-3 h-3 fill-current" />
            <span>Kill</span>
          </button>
        ) : (
          <button
            onClick={() => handleRunCommand()}
            disabled={!commandInput.trim()}
            className="p-1 hover:bg-[#21262d] rounded text-[#8b949e] hover:text-white transition-colors disabled:opacity-30"
          >
            <Play className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
    </div>
  );
};
