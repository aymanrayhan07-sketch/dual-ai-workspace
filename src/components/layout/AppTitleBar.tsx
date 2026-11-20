import React, { useState, useEffect } from 'react';
import { 
  Bot, 
  Sparkles, 
  FolderGit2, 
  Settings, 
  RefreshCw, 
  Database,
  CloudCheck,
  CheckCircle2,
  ExternalLink,
  ChevronRight,
  Activity
} from 'lucide-react';
import { useWorkspaceStore } from '../../stores/workspaceStore';
import { CloudStorageService } from '../../services/cloudStorageService';
import { User } from '@supabase/supabase-js';

interface AppTitleBarProps {
  onOpenSettings: () => void;
  onOpenContextInspector: () => void;
  onOpenAuth: () => void;
}

export const AppTitleBar: React.FC<AppTitleBarProps> = ({
  onOpenSettings,
  onOpenContextInspector,
  onOpenAuth,
}) => {
  const { 
    activeProjectName, 
    activeProjectPath, 
    setActiveProject, 
    sharedContext,
    workspaceMode,
    setWorkspaceMode,
    isMockMode,
    setIsMockMode,
    setIsDiagnosticsOpen
  } = useWorkspaceStore();

  const [isEditingPath, setIsEditingPath] = useState(false);
  const [tempPath, setTempPath] = useState(activeProjectPath);
  const [currentUser, setCurrentUser] = useState<User | null>(null);

  useEffect(() => {
    CloudStorageService.getCurrentUser().then(setCurrentUser);
    const unsubscribe = CloudStorageService.onAuthStateChange(setCurrentUser);
    return () => unsubscribe();
  }, []);

  const handleSavePath = () => {
    setIsEditingPath(false);
    if (tempPath.trim()) {
      const parts = tempPath.replace(/\\/g, '/').split('/').filter(Boolean);
      const name = parts[parts.length - 1] || 'workspace-project';
      setActiveProject(name, tempPath.trim());
    }
  };

  return (
    <div className="h-10 bg-[#0d1117] border-b border-[#21262d] px-3 flex items-center justify-between select-none text-xs text-[#c9d1d9] flex-shrink-0 z-20 font-sans">
      {/* Left: Product Identity & Project Selector */}
      <div className="flex items-center gap-3">
        {/* App Logo & Title */}
        <div className="flex items-center gap-2 pr-2 border-r border-[#30363d]">
          <div className="w-6 h-6 rounded bg-gradient-to-tr from-blue-600 via-indigo-600 to-cyan-500 flex items-center justify-center shadow-sm">
            <Bot className="w-3.5 h-3.5 text-white" />
          </div>
          <span className="font-bold text-white tracking-wide text-xs flex items-center gap-1.5">
            DUAL AI <span className="text-[10px] text-blue-400 font-mono px-1.5 py-0.2 bg-blue-950/80 border border-blue-800/60 rounded">WORKSPACE</span>
          </span>
        </div>

        {/* Project Selector */}
        <div className="flex items-center gap-1.5">
          <FolderGit2 className="w-3.5 h-3.5 text-blue-400 flex-shrink-0" />
          {isEditingPath ? (
            <div className="flex items-center gap-1">
              <input
                type="text"
                value={tempPath}
                onChange={(e) => setTempPath(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleSavePath();
                  if (e.key === 'Escape') setIsEditingPath(false);
                }}
                className="bg-[#161b22] border border-blue-500 rounded px-2 py-0.5 text-xs text-white font-mono focus:outline-none w-72"
                autoFocus
              />
              <button
                onClick={handleSavePath}
                className="px-2 py-0.5 bg-blue-600 hover:bg-blue-500 text-white rounded text-[11px]"
              >
                Set
              </button>
            </div>
          ) : (
            <button
              onClick={() => {
                setTempPath(activeProjectPath);
                setIsEditingPath(true);
              }}
              title="Click to change local workspace directory"
              className="flex items-center gap-1.5 px-2 py-1 rounded bg-[#161b22] hover:bg-[#21262d] border border-[#30363d] text-left transition-colors"
            >
              <span className="font-semibold text-white truncate max-w-[140px]">{activeProjectName}</span>
              <span className="text-[11px] text-[#8b949e] font-mono truncate max-w-[200px]">({activeProjectPath})</span>
            </button>
          )}
        </div>
      </div>

      {/* Center: 3-Mode Operating Selector, Shared Context Pill & Diagnostics */}
      <div className="flex items-center gap-2">
        {/* 3-Mode Segmented Selector (Demo / LLM Test / Full Integration) */}
        <div className="flex items-center bg-[#161b22] border border-[#30363d] rounded-full p-0.5 text-[11px] font-mono shadow-sm">
          <button
            onClick={() => setWorkspaceMode('demo')}
            className={`flex items-center gap-1.5 px-2.5 py-0.5 rounded-full transition-all ${
              workspaceMode === 'demo'
                ? 'bg-amber-950/80 text-amber-300 border border-amber-700/80 font-semibold shadow-sm'
                : 'text-[#8b949e] hover:text-white'
            }`}
            title="Demo Mode: Simulated development activities & mock bridge. No API keys required."
          >
            <span className={`w-1.5 h-1.5 rounded-full ${workspaceMode === 'demo' ? 'bg-amber-400' : 'bg-transparent'}`} />
            <span>Demo Mode</span>
          </button>

          <button
            onClick={() => setWorkspaceMode('llm_test')}
            className={`flex items-center gap-1.5 px-2.5 py-0.5 rounded-full transition-all ${
              workspaceMode === 'llm_test'
                ? 'bg-blue-950/80 text-blue-300 border border-blue-700/80 font-semibold shadow-sm'
                : 'text-[#8b949e] hover:text-white'
            }`}
            title="LLM Test Mode: Interactive natural chat with live models in both panels (no autonomous tool actions)."
          >
            <span className={`w-1.5 h-1.5 rounded-full ${workspaceMode === 'llm_test' ? 'bg-blue-400' : 'bg-transparent'}`} />
            <span>LLM Test</span>
          </button>

          <button
            onClick={() => setWorkspaceMode('full_integration')}
            className={`flex items-center gap-1.5 px-2.5 py-0.5 rounded-full transition-all ${
              workspaceMode === 'full_integration'
                ? 'bg-emerald-950/80 text-emerald-300 border border-emerald-700/80 font-semibold shadow-sm'
                : 'text-[#8b949e] hover:text-white'
            }`}
            title="Full Integration Mode: Autonomous coding agent with file/terminal tools + research assistant + shared-context bridge."
          >
            <span className={`w-1.5 h-1.5 rounded-full ${workspaceMode === 'full_integration' ? 'bg-emerald-400' : 'bg-transparent'}`} />
            <span>Full Integration</span>
          </button>
        </div>

        {/* Shared Context Live Synchronization Pill */}
        <button
          onClick={onOpenContextInspector}
          title="Inspect live 4-state shared memory connecting both AI panels"
          className="flex items-center gap-2 px-3 py-1 rounded-full bg-[#161b22] hover:bg-[#21262d] border border-[#30363d] hover:border-blue-500/50 transition-all text-xs"
        >
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          <span className="text-[#8b949e]">Shared Context:</span>
          <span className="text-white font-medium">{sharedContext.filesTouched.length} files touched</span>
          <span className="text-[10px] text-blue-400 font-mono">Inspect ↗</span>
        </button>

        {/* Bridge Diagnostics Button */}
        <button
          onClick={() => setIsDiagnosticsOpen(true)}
          title="Open Bridge Diagnostics & Payload Verification"
          className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#161b22] hover:bg-[#21262d] border border-[#30363d] hover:border-cyan-500/50 text-xs text-cyan-300 transition-colors"
        >
          <Activity className="w-3.5 h-3.5 text-cyan-400" />
          <span className="font-mono text-[11px]">Diagnostics</span>
        </button>
      </div>

      {/* Right: Cloud Sync, BYOK Settings & Window Controls */}
      <div className="flex items-center gap-2">
        {/* Cloud Sync Button */}
        <button
          onClick={onOpenAuth}
          className="flex items-center gap-1.5 px-2.5 py-1 rounded bg-[#161b22] hover:bg-[#21262d] border border-[#30363d] text-xs text-[#c9d1d9] hover:text-white transition-colors"
          title="Cloud conversation persistence (Supabase / PostgreSQL)"
        >
          <Database className="w-3.5 h-3.5 text-cyan-400" />
          <span>{currentUser ? currentUser.email?.split('@')[0] : 'Cloud Sync'}</span>
        </button>

        {/* Settings Button */}
        <button
          onClick={onOpenSettings}
          className="p-1.5 rounded hover:bg-[#21262d] text-[#8b949e] hover:text-white transition-colors"
          title="Configure BYOK API Keys &amp; Models"
        >
          <Settings className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
