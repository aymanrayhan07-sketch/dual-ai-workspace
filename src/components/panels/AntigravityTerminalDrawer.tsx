import React, { useState, useRef, useEffect } from 'react';
import { 
  Terminal as TerminalIcon, 
  Play, 
  Square, 
  Trash2, 
  X, 
  ChevronRight, 
  CheckCircle2, 
  AlertCircle 
} from 'lucide-react';
import { useWorkspaceStore } from '../../stores/workspaceStore';
import { DesktopBridgeService } from '../../services/desktopBridgeService';

interface AntigravityTerminalDrawerProps {
  isOpen: boolean;
  onClose: () => void;
}

export const AntigravityTerminalDrawer: React.FC<AntigravityTerminalDrawerProps> = ({
  isOpen,
  onClose,
}) => {
  const { activeProjectPath } = useWorkspaceStore();
  const [commandInput, setCommandInput] = useState('');
  const [terminalLogs, setTerminalLogs] = useState<Array<{
    id: string;
    command: string;
    output: string;
    status: 'running' | 'success' | 'failed';
    timestamp: number;
  }>>([
    {
      id: 'init-cmd-1',
      command: 'git status',
      output: 'On branch main\nYour branch is up to date with \'origin/main\'.\n\nChanges ready for commit in Dual AI Workspace.\nWorking tree clean.',
      status: 'success',
      timestamp: Date.now() - 3600000,
    },
  ]);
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

  if (!isOpen) return null;

  return (
    <div className="absolute inset-x-0 bottom-0 h-72 bg-[#131314] border-t border-[#3c4043] z-20 flex flex-col shadow-2xl font-mono text-xs animate-in slide-in-from-bottom duration-200">
      {/* Titlebar */}
      <div className="h-8 px-3 bg-[#1e1f20] border-b border-[#2e3134] flex items-center justify-between text-[#c4c7c5]">
        <div className="flex items-center gap-2">
          <TerminalIcon className="w-3.5 h-3.5 text-blue-400" />
          <span className="font-semibold text-white text-[11px]">Antigravity PowerShell Terminal</span>
          <span className="text-[10px] text-[#8e918f] truncate max-w-[200px]">({activeProjectPath})</span>
        </div>

        <div className="flex items-center gap-1.5">
          {/* Quick preset commands */}
          <button
            onClick={() => handleRunCommand('npm run build:vite')}
            className="px-2 py-0.5 bg-[#282a2d] hover:bg-[#34373a] rounded text-[10px] text-[#c4c7c5] hover:text-white transition-colors"
          >
            build:vite
          </button>
          <button
            onClick={() => handleRunCommand('git status')}
            className="px-2 py-0.5 bg-[#282a2d] hover:bg-[#34373a] rounded text-[10px] text-[#c4c7c5] hover:text-white transition-colors"
          >
            git status
          </button>
          <button
            onClick={() => setTerminalLogs([])}
            className="p-1 hover:bg-[#282a2d] rounded text-[#8e918f] hover:text-white transition-colors"
            title="Clear terminal"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={onClose}
            className="p-1 hover:bg-[#282a2d] rounded text-[#8e918f] hover:text-white transition-colors"
            title="Close terminal"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Terminal Log Stream */}
      <div className="flex-1 overflow-y-auto p-3 space-y-3 bg-[#0e0f10] text-[#c4c7c5] font-mono leading-relaxed select-text">
        {terminalLogs.map((log) => (
          <div key={log.id} className="space-y-1">
            <div className="flex items-center gap-1.5 text-blue-400">
              <ChevronRight className="w-3 h-3 flex-shrink-0" />
              <span className="font-semibold text-white">{log.command}</span>
              {log.status === 'running' && (
                <span className="text-[10px] text-amber-400 animate-pulse ml-2">● running...</span>
              )}
              {log.status === 'success' && (
                <span className="text-[10px] text-emerald-400 flex items-center gap-1 ml-2">
                  <CheckCircle2 className="w-3 h-3" /> exit 0
                </span>
              )}
              {log.status === 'failed' && (
                <span className="text-[10px] text-rose-400 flex items-center gap-1 ml-2">
                  <AlertCircle className="w-3 h-3" /> failed
                </span>
              )}
            </div>
            <pre className="text-[11px] text-[#9aa0a6] whitespace-pre-wrap pl-4 font-mono">
              {log.output}
            </pre>
          </div>
        ))}
        <div ref={bottomRef} />
      </div>

      {/* Input Bar */}
      <div className="h-9 px-3 bg-[#18191a] border-t border-[#2e3134] flex items-center gap-2">
        <span className="text-blue-400 text-xs">PS &gt;</span>
        <input
          type="text"
          value={commandInput}
          onChange={(e) => setCommandInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') handleRunCommand();
          }}
          disabled={isRunning}
          placeholder={isRunning ? 'Command executing...' : 'Type PowerShell or npm command (e.g. npm test, dir)...'}
          className="flex-1 bg-transparent text-xs text-white placeholder-[#5f6368] focus:outline-none font-mono"
        />
        {isRunning ? (
          <button
            onClick={() => setIsRunning(false)}
            className="flex items-center gap-1 px-2 py-1 bg-rose-600 hover:bg-rose-500 text-white rounded text-[10px] transition-colors"
          >
            <Square className="w-3 h-3 fill-current" />
            <span>Kill</span>
          </button>
        ) : (
          <button
            onClick={() => handleRunCommand()}
            disabled={!commandInput.trim()}
            className="p-1 hover:bg-[#282a2d] rounded text-[#c4c7c5] hover:text-white transition-colors disabled:opacity-40"
          >
            <Play className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
    </div>
  );
};
