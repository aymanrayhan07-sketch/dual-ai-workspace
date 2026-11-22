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
    openFileInEditor,
    previewUrl,
    setPreviewUrl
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

  const backgroundTasks = [
    { id: 'task-1', name: 'Recompile Vite frontend', status: 'completed' },
    { id: 'task-2', name: 'Compile Electron TypeScript', status: 'completed' },
    { id: 'task-3', name: 'Build Vite with new authentic UI components', status: 'completed' },
    { id: 'task-4', name: 'Verify Vite production build', status: 'completed' },
  ];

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
            placeholder="Search or enter a URL..."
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
          <span>Review Changes</span>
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

      {/* 3. Artifacts Section */}
      <div className="p-3 border-b border-[#21262d] space-y-1.5">
        <div className="text-[10px] uppercase font-mono tracking-wider text-[#8b949e]">
          Artifacts (1)
        </div>
        <div
          onClick={() => openFileInEditor('ARCHITECTURE_AND_ROADMAP.md')}
          className="flex items-center gap-2 p-2 rounded-lg bg-[#161b22] hover:bg-[#21262d] cursor-pointer text-[#c9d1d9] hover:text-white transition-colors border border-[#30363d]"
        >
          <FileCode className="w-3.5 h-3.5 text-blue-400 flex-shrink-0" />
          <span className="truncate text-xs">Architecture And Roadmap</span>
        </div>
      </div>

      {/* 4. Background Tasks Section */}
      <div className="flex-1 overflow-y-auto p-3 space-y-2">
        <div className="flex items-center justify-between text-[10px] uppercase font-mono tracking-wider text-[#8b949e]">
          <span>Background Tasks ({backgroundTasks.length})</span>
          <span className="text-emerald-400 font-sans">Active</span>
        </div>

        <div className="space-y-1">
          {backgroundTasks.map((task) => (
            <div
              key={task.id}
              className="flex items-center justify-between p-2 rounded-lg bg-[#161b22]/70 border border-[#21262d] text-xs text-[#8b949e]"
            >
              <div className="flex items-center gap-2 truncate pr-1">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 flex-shrink-0" />
                <span className="truncate text-[11px] text-[#c9d1d9]">{task.name}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
