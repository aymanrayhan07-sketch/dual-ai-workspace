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
  Activity,
  Maximize,
  Minimize
} from 'lucide-react';
import { useWorkspaceStore } from '../../stores/workspaceStore';
import { CloudStorageService } from '../../services/cloudStorageService';
import { DesktopBridgeService } from '../../services/desktopBridgeService';
import { ProjectHistoryService } from '../../services/projectHistoryService';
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
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    CloudStorageService.getCurrentUser().then(setCurrentUser);
    const unsubscribe = CloudStorageService.onAuthStateChange(setCurrentUser);
    DesktopBridgeService.isWindowFullscreen().then(setIsFullscreen);
    const unsubFs = DesktopBridgeService.onWindowFullscreenChanged(setIsFullscreen);
    return () => {
      unsubscribe();
      unsubFs();
    };
  }, []);

  const handleSavePath = () => {
    setIsEditingPath(false);
    if (tempPath.trim()) {
      const parts = tempPath.replace(/\\/g, '/').split('/').filter(Boolean);
      const name = parts[parts.length - 1] || 'workspace-project';
      setActiveProject(name, tempPath.trim());
      ProjectHistoryService.addRecentProject(name, tempPath.trim());
    }
  };

  const handleBrowseFolder = async () => {
    const selected = await DesktopBridgeService.openDirectory();
    if (selected) {
      const parts = selected.replace(/\\/g, '/').split('/').filter(Boolean);
      const name = parts[parts.length - 1] || selected;
      setActiveProject(name, selected);
      ProjectHistoryService.addRecentProject(name, selected);
      setIsEditingPath(false);
    }
  };

  return (
    <div className="h-11 bg-[#0b0c10]/90 backdrop-blur-md border-b border-white/[0.08] px-3.5 flex items-center justify-between select-none text-xs text-zinc-300 flex-shrink-0 z-20 font-sans shadow-sm">
      {/* Left: Product Identity & Project Selector */}
      <div className="flex items-center gap-3">
        {/* App Logo & Title */}
        <div className="flex items-center gap-2 pr-3 border-r border-white/[0.08]">
          <div className="w-6 h-6 rounded-lg bg-gradient-to-tr from-blue-600 via-indigo-600 to-purple-600 flex items-center justify-center shadow-md shadow-indigo-500/20">
            <Bot className="w-3.5 h-3.5 text-white" />
          </div>
          <div className="flex items-center gap-1.5">
            <span className="font-bold text-white tracking-wide text-xs">
              DUAL AI
            </span>
            <span className="text-[10px] text-indigo-300 font-mono px-1.5 py-0.5 bg-indigo-500/15 border border-indigo-500/30 rounded-md font-medium">
              WORKSPACE
            </span>
          </div>
        </div>

        {/* Project Selector */}
        <div className="flex items-center gap-1.5">
          <FolderGit2 className="w-3.5 h-3.5 text-indigo-400 flex-shrink-0" />
          {isEditingPath ? (
            <div className="flex items-center gap-1.5">
              <input
                type="text"
                value={tempPath}
                onChange={(e) => setTempPath(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleSavePath();
                  if (e.key === 'Escape') setIsEditingPath(false);
                }}
                className="bg-zinc-900 border border-indigo-500/80 rounded-lg px-2.5 py-0.5 text-xs text-white font-mono focus:outline-none w-72 shadow-inner"
                autoFocus
              />
              <button
                onClick={handleSavePath}
                className="px-2.5 py-0.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-md text-[11px] font-medium transition-colors shadow-sm"
              >
                Set
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-1">
              <button
                onClick={() => {
                  setTempPath(activeProjectPath);
                  setIsEditingPath(true);
                }}
                title="Click to edit workspace path"
                className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-zinc-900/80 hover:bg-zinc-800/80 border border-white/[0.08] hover:border-zinc-700 text-left transition-all group"
              >
                <span className="font-medium text-zinc-200 group-hover:text-white truncate max-w-[140px] text-xs">
                  {activeProjectName}
                </span>
                <span className="text-[10px] text-zinc-500 font-mono truncate max-w-[180px]">
                  ({activeProjectPath})
                </span>
              </button>
              <button
                onClick={handleBrowseFolder}
                title="Open local project folder on your machine"
                className="px-2 py-1 rounded-lg bg-zinc-900/80 hover:bg-zinc-800 border border-white/[0.08] hover:border-indigo-500/40 text-[11px] text-indigo-300 hover:text-white transition-colors"
              >
                Open Folder
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Center: Operating Mode Selector, Shared Context Pill & Diagnostics */}
      <div className="flex items-center gap-2.5">
        {/* 2-Mode Segmented Selector (Chat Only / Full Agent) */}
        <div className="flex items-center bg-zinc-900/90 border border-white/[0.08] rounded-full p-0.5 text-[11px] font-sans shadow-inner">
          <button
            onClick={() => setWorkspaceMode('llm_test')}
            className={`flex items-center gap-1.5 px-2.5 py-0.5 rounded-full transition-all duration-150 ${
              workspaceMode === 'llm_test'
                ? 'bg-blue-500/15 text-blue-300 border border-blue-500/30 font-medium shadow-sm'
                : 'text-zinc-400 hover:text-zinc-200 hover:bg-white/[0.04]'
            }`}
            title="Chat Only Mode: Interactive natural chat with live models in both panels without modifying files or running commands."
          >
            <span
              className={`w-1.5 h-1.5 rounded-full transition-all ${
                workspaceMode === 'llm_test' ? 'bg-blue-400 shadow-[0_0_6px_rgba(96,165,250,0.8)]' : 'bg-transparent'
              }`}
            />
            <span>Chat Only</span>
          </button>

          <button
            onClick={() => setWorkspaceMode('full_integration')}
            className={`flex items-center gap-1.5 px-2.5 py-0.5 rounded-full transition-all duration-150 ${
              workspaceMode === 'full_integration'
                ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 font-medium shadow-sm'
                : 'text-zinc-400 hover:text-zinc-200 hover:bg-white/[0.04]'
            }`}
            title="Full Agent Mode: Autonomous coding agent with file/terminal tools + research assistant + shared-context bridge."
          >
            <span
              className={`w-1.5 h-1.5 rounded-full transition-all ${
                workspaceMode === 'full_integration' ? 'bg-emerald-400 shadow-[0_0_6px_rgba(52,211,153,0.8)]' : 'bg-transparent'
              }`}
            />
            <span>Full Agent</span>
          </button>
        </div>

        {/* Shared Context Live Synchronization Pill */}
        <button
          onClick={onOpenContextInspector}
          title="Inspect live 4-state shared memory connecting both AI panels"
          className="flex items-center gap-2 px-3 py-1 rounded-full bg-zinc-900/80 hover:bg-zinc-800/80 border border-white/[0.08] hover:border-indigo-500/40 transition-all text-xs group shadow-sm"
        >
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse shadow-[0_0_8px_rgba(52,211,153,0.8)]" />
          <span className="text-zinc-400 font-normal">Shared Context:</span>
          <span className="text-zinc-200 font-medium group-hover:text-white">
            {sharedContext.filesTouched.length} files
          </span>
          <span className="text-[10px] text-indigo-400 font-mono font-medium ml-0.5">Inspect ↗</span>
        </button>

        {/* Bridge Diagnostics Button */}
        <button
          onClick={() => setIsDiagnosticsOpen(true)}
          title="Open Bridge Diagnostics & Payload Verification"
          className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-zinc-900/80 hover:bg-zinc-800/80 border border-white/[0.08] hover:border-cyan-500/40 text-xs text-cyan-300 transition-colors shadow-sm"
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
          className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-zinc-900/80 hover:bg-zinc-800/80 border border-white/[0.08] hover:border-zinc-700 text-xs text-zinc-300 hover:text-white transition-all shadow-sm"
          title="Cloud conversation persistence (Supabase / PostgreSQL)"
        >
          <Database className="w-3.5 h-3.5 text-cyan-400" />
          <span className="font-medium">{currentUser ? currentUser.email?.split('@')[0] : 'Cloud Sync'}</span>
        </button>

        {/* Fullscreen Toggle Button */}
        <button
          onClick={async () => {
            const next = await DesktopBridgeService.toggleWindowFullscreen();
            setIsFullscreen(next);
          }}
          className={`p-1.5 rounded-lg border transition-all shadow-sm ${
            isFullscreen
              ? 'bg-indigo-500/20 border-indigo-500/40 text-indigo-300 hover:text-white'
              : 'bg-zinc-900/80 hover:bg-zinc-800 border-white/[0.08] hover:border-zinc-700 text-zinc-400 hover:text-white'
          }`}
          title={isFullscreen ? 'Exit Full Screen (F11)' : 'Enter App Full Screen (F11)'}
        >
          {isFullscreen ? <Minimize className="w-4 h-4" /> : <Maximize className="w-4 h-4" />}
        </button>

        {/* Settings Button */}
        <button
          onClick={onOpenSettings}
          className="p-1.5 rounded-lg bg-zinc-900/80 hover:bg-zinc-800 border border-white/[0.08] hover:border-zinc-700 text-zinc-400 hover:text-white transition-all shadow-sm"
          title="Configure BYOK API Keys & Models"
        >
          <Settings className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
