import React, { useState } from 'react';
import { 
  Search, 
  X, 
  FileCode, 
  FolderOpen, 
  Terminal, 
  Globe, 
  FileText, 
  CheckCircle2, 
  Clock, 
  ChevronRight, 
  ExternalLink,
  Layers,
  Sparkles
} from 'lucide-react';
import { useWorkspaceStore } from '../../stores/workspaceStore';

export const CodingAgentUtilityPanel: React.FC = () => {
  const { 
    isLeftUtilityOpen, 
    setIsLeftUtilityOpen, 
    setCoderViewMode,
    setIsQuickFileFinderOpen,
    sharedContext,
    openFiles,
    openFileInEditor,
    previewUrl,
    setPreviewUrl,
    coderStatus
  } = useWorkspaceStore();

  const [searchUrl, setSearchUrl] = useState('');

  if (!isLeftUtilityOpen) return null;

  const handleSearchSubmit = () => {
    if (!searchUrl.trim()) return;
    if (searchUrl.startsWith('http://') || searchUrl.startsWith('https://')) {
      setPreviewUrl(searchUrl.trim());
      setCoderViewMode('preview');
    } else {
      openFileInEditor(searchUrl.trim());
    }
  };

  const recentFiles = sharedContext.filesTouched.length > 0
    ? sharedContext.filesTouched.slice(-5).reverse().map((f) => ({ path: f.path, name: f.path.split('/').pop() || f.path }))
    : openFiles.slice(-5).map((f) => ({ path: f.path, name: f.name }));

  const recentActivities = sharedContext.events.slice(-6).reverse().map((evt) => ({
    id: evt.id,
    name: evt.description,
    status: evt.type === 'error_encountered' ? 'error' : 'completed',
  }));

  return (
    <div className="w-60 bg-[#090a0f] border-l border-white/[0.08] flex flex-col h-full flex-shrink-0 select-none text-xs font-sans text-zinc-300 z-20 animate-in slide-in-from-right-2 duration-150">
      {/* 1. Search / URL Input Bar */}
      <div className="p-3 border-b border-white/[0.06] space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-semibold tracking-wider uppercase text-zinc-500">
            Workspace Tools
          </span>
          <button
            onClick={() => setIsLeftUtilityOpen(false)}
            className="p-1 hover:bg-white/[0.06] rounded-lg text-zinc-500 hover:text-white transition-colors"
            title="Close Panel"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="flex items-center gap-1.5 bg-zinc-900/80 border border-white/[0.08] rounded-xl px-2.5 py-1.5">
          <Search className="w-3.5 h-3.5 text-zinc-500 flex-shrink-0" />
          <input
            type="text"
            value={searchUrl}
            onChange={(e) => setSearchUrl(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleSearchSubmit();
            }}
            placeholder="Open file path or URL..."
            className="bg-transparent text-xs text-white placeholder-zinc-500 focus:outline-none w-full font-sans"
          />
        </div>
      </div>

      {/* 2. Primary Tool Links */}
      <div className="p-2 border-b border-white/[0.06] space-y-0.5">
        <button
          onClick={() => setCoderViewMode('files')}
          className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl hover:bg-white/[0.04] text-zinc-300 hover:text-white transition-all text-left"
        >
          <FileText className="w-4 h-4 text-cyan-400" />
          <span>Project Explorer</span>
        </button>

        <button
          onClick={() => setIsQuickFileFinderOpen(true)}
          className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl hover:bg-white/[0.04] text-zinc-300 hover:text-white transition-all text-left"
          title="Quick File Finder (Ctrl+P)"
        >
          <FolderOpen className="w-4 h-4 text-amber-400" />
          <span>Open File</span>
        </button>

        <button
          onClick={() => setCoderViewMode('terminal')}
          className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl hover:bg-white/[0.04] text-zinc-300 hover:text-white transition-all text-left"
        >
          <Terminal className="w-4 h-4 text-emerald-400" />
          <span>Terminal</span>
        </button>

        <button
          onClick={() => setCoderViewMode('preview')}
          className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl hover:bg-white/[0.04] text-zinc-300 hover:text-white transition-all text-left"
        >
          <Globe className="w-4 h-4 text-indigo-400" />
          <span>Browser Preview</span>
        </button>
      </div>

      {/* 3. Recent / Touched Files Section */}
      <div className="p-3 border-b border-[#21262d] space-y-1.5">
        <div className="text-[10px] uppercase font-mono tracking-wider text-[#8b949e]">
          Workspace Files ({recentFiles.length})
        </div>
        {recentFiles.length > 0 ? (
          <div className="space-y-1">
            {recentFiles.map((file) => (
              <div
                key={file.path}
                onClick={() => openFileInEditor(file.path)}
                className="flex items-center gap-2 p-2 rounded-lg bg-[#161b22] hover:bg-[#21262d] cursor-pointer text-[#c9d1d9] hover:text-white transition-colors border border-[#30363d]"
                title={file.path}
              >
                <FileCode className="w-3.5 h-3.5 text-blue-400 flex-shrink-0" />
                <span className="truncate text-xs">{file.name}</span>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-[11px] text-zinc-500 py-1">
            No modified files in current session yet.
          </div>
        )}
      </div>

      {/* 4. Live Agent Activity Log */}
      <div className="flex-1 overflow-y-auto p-3 space-y-2">
        <div className="flex items-center justify-between text-[10px] uppercase font-mono tracking-wider text-[#8b949e]">
          <span>Agent Activity ({recentActivities.length})</span>
          <span className={coderStatus !== 'idle' ? 'text-cyan-400 font-sans animate-pulse' : 'text-emerald-400 font-sans'}>
            {coderStatus !== 'idle' ? 'Running' : 'Ready'}
          </span>
        </div>

        <div className="space-y-1">
          {recentActivities.length > 0 ? (
            recentActivities.map((task) => (
              <div
                key={task.id}
                className="flex items-center justify-between p-2 rounded-lg bg-[#161b22]/70 border border-[#21262d] text-xs text-[#8b949e]"
                title={task.name}
              >
                <div className="flex items-center gap-2 truncate pr-1">
                  {task.status === 'error' ? (
                    <Clock className="w-3.5 h-3.5 text-amber-400 flex-shrink-0" />
                  ) : (
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 flex-shrink-0" />
                  )}
                  <span className="truncate text-[11px] text-[#c9d1d9]">{task.name}</span>
                </div>
              </div>
            ))
          ) : (
            <div className="p-2.5 rounded-lg bg-[#161b22]/40 border border-[#21262d]/60 text-[11px] text-zinc-500">
              Send a task to the Coding Agent to monitor live operations.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
