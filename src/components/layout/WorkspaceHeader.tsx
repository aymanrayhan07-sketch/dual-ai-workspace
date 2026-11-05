import React, { useState, useEffect } from 'react';
import { 
  FolderGit2, 
  Settings, 
  Layers, 
  Database, 
  Sparkles, 
  Bot, 
  Compass, 
  Maximize2, 
  Minimize2,
  Share2,
  User as UserIcon,
  CloudCheck
} from 'lucide-react';
import { useWorkspaceStore } from '../../stores/workspaceStore';
import { CloudStorageService } from '../../services/cloudStorageService';
import { AuthModal } from '../auth/AuthModal';
import { User } from '@supabase/supabase-js';

export const WorkspaceHeader: React.FC = () => {
  const { 
    activeProjectName, 
    activeProjectPath, 
    setActiveProject, 
    setIsSettingsOpen, 
    setIsContextInspectorOpen,
    sharedContext 
  } = useWorkspaceStore();

  const [isEditingPath, setIsEditingPath] = useState(false);
  const [tempPath, setTempPath] = useState(activeProjectPath);
  const [isAuthOpen, setIsAuthOpen] = useState(false);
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
    <header className="h-12 border-b border-[#21262d] bg-[#0d1117] px-4 flex items-center justify-between select-none z-10 flex-shrink-0">
      {/* Left: Branding & Project Directory Selector */}
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-md bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center shadow-sm">
            <Sparkles className="w-4 h-4 text-white" />
          </div>
          <span className="font-semibold text-sm tracking-tight text-white flex items-center gap-1.5">
            DUAL <span className="text-blue-400 font-mono text-xs px-1.5 py-0.5 rounded bg-blue-950/70 border border-blue-800/60">WORKSPACE</span>
          </span>
        </div>

        <div className="h-4 w-px bg-[#30363d]" />

        {/* Project Selector */}
        <div className="flex items-center gap-2 text-xs text-[#8b949e]">
          <FolderGit2 className="w-3.5 h-3.5 text-blue-400" />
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
                className="bg-[#161b22] border border-blue-500 rounded px-2 py-0.5 text-xs text-white font-mono focus:outline-none w-80"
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
              title="Click to change project directory"
              className="flex items-center gap-1.5 bg-[#161b22] hover:bg-[#21262d] border border-[#30363d] hover:border-[#484f58] px-2.5 py-1 rounded text-xs font-mono text-[#c9d1d9] transition-colors"
            >
              <span className="text-white font-medium">{activeProjectName}</span>
              <span className="text-[#8b949e] text-[11px] truncate max-w-[240px]">({activeProjectPath})</span>
            </button>
          )}
        </div>
      </div>

      {/* Center: Dual Agent Indicator */}
      <div className="hidden md:flex items-center gap-3 bg-[#161b22] border border-[#30363d] px-3 py-1 rounded-full text-xs">
        <div className="flex items-center gap-1.5 text-blue-400 font-medium">
          <Bot className="w-3.5 h-3.5" />
          <span>Coding Agent</span>
        </div>
        <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
        <div className="flex items-center gap-1 text-[#8b949e] font-mono text-[11px]">
          <Share2 className="w-3 h-3 text-indigo-400" />
          <span>Shared Context</span>
        </div>
        <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
        <div className="flex items-center gap-1.5 text-purple-400 font-medium">
          <Compass className="w-3.5 h-3.5" />
          <span>Research Assistant</span>
        </div>
      </div>

      {/* Right Actions: Context Inspector, Cloud Sync, Settings */}
      <div className="flex items-center gap-2">
        <button
          onClick={() => setIsContextInspectorOpen(true)}
          className="flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium bg-[#161b22] hover:bg-[#21262d] text-[#c9d1d9] hover:text-white border border-[#30363d] hover:border-indigo-500/50 rounded transition-colors"
          title="Inspect live shared project context"
        >
          <Layers className="w-3.5 h-3.5 text-indigo-400" />
          <span>Shared Context</span>
          <span className="bg-indigo-950 text-indigo-300 font-mono text-[10px] px-1 rounded border border-indigo-800">
            {sharedContext.filesTouched.length} files
          </span>
        </button>

        <button
          onClick={() => setIsAuthOpen(true)}
          className={`flex items-center gap-1.5 px-2.5 py-1 text-xs font-mono rounded border transition-colors ${
            currentUser
              ? 'bg-emerald-950/60 border-emerald-700/70 text-emerald-300 hover:bg-emerald-900/60'
              : 'bg-[#161b22] border-[#30363d] text-[#8b949e] hover:text-white hover:bg-[#21262d]'
          }`}
          title={currentUser ? `Signed in as ${currentUser.email}` : 'Sign in to sync conversations to PostgreSQL'}
        >
          <Database className={`w-3.5 h-3.5 ${currentUser ? 'text-emerald-400' : 'text-[#8b949e]'}`} />
          <span className="hidden sm:inline">
            {currentUser ? currentUser.email?.split('@')[0] : 'Cloud Sync'}
          </span>
          <span className={`text-[10px] px-1 rounded ${
            currentUser ? 'bg-emerald-900/80 text-emerald-200' : 'bg-[#21262d] text-[#8b949e]'
          }`}>
            {currentUser ? 'Synced' : 'Off'}
          </span>
        </button>

        <button
          onClick={() => setIsSettingsOpen(true)}
          className="p-1.5 text-[#8b949e] hover:text-white hover:bg-[#21262d] rounded border border-[#30363d] transition-colors"
          title="BYOK & Model Settings"
        >
          <Settings className="w-4 h-4" />
        </button>
      </div>

      {/* Cloud Authentication & Sync Modal */}
      <AuthModal
        isOpen={isAuthOpen}
        onClose={() => setIsAuthOpen(false)}
      />
    </header>
  );
};
