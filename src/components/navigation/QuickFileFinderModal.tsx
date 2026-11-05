import React, { useState, useEffect } from 'react';
import { Search, X, FileCode, FileText, Image as ImageIcon, ChevronDown } from 'lucide-react';
import { useWorkspaceStore } from '../../stores/workspaceStore';

export const QuickFileFinderModal: React.FC = () => {
  const { 
    isQuickFileFinderOpen, 
    setIsQuickFileFinderOpen, 
    activeProjectPath,
    openFileInEditor 
  } = useWorkspaceStore();

  const [query, setQuery] = useState('');

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'p') {
        e.preventDefault();
        setIsQuickFileFinderOpen(true);
      }
      if (e.key === 'Escape' && isQuickFileFinderOpen) {
        setIsQuickFileFinderOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isQuickFileFinderOpen]);

  if (!isQuickFileFinderOpen) return null;

  const recentFiles = [
    { name: 'ARCHITECTURE_AND_ROADMAP.md', path: 'ARCHITECTURE_AND_ROADMAP.md', type: 'doc' },
    { name: 'package.json', path: 'package.json', type: 'code' },
    { name: 'tsconfig.json', path: 'tsconfig.json', type: 'code' },
    { name: 'src/App.tsx', path: 'src/App.tsx', type: 'code' },
    { name: 'src/stores/workspaceStore.ts', path: 'src/stores/workspaceStore.ts', type: 'code' },
    { name: 'src/components/panels/CodingAgentWorkspace.tsx', path: 'src/components/panels/CodingAgentWorkspace.tsx', type: 'code' },
    { name: 'src/components/panels/ResearchWorkspace.tsx', path: 'src/components/panels/ResearchWorkspace.tsx', type: 'code' },
  ];

  const filtered = recentFiles.filter(f =>
    f.name.toLowerCase().includes(query.toLowerCase()) ||
    f.path.toLowerCase().includes(query.toLowerCase())
  );

  const handleSelect = (path: string) => {
    openFileInEditor(path);
    setIsQuickFileFinderOpen(false);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-20 bg-black/60 backdrop-blur-sm animate-in fade-in duration-100">
      <div className="relative w-full max-w-lg bg-[#161b22] border border-[#30363d] rounded-2xl shadow-2xl overflow-hidden font-sans text-xs text-[#c9d1d9]">
        {/* Search Input Bar */}
        <div className="p-3 border-b border-[#30363d] flex items-center gap-2 bg-[#0d1117]">
          <button className="flex items-center gap-1 text-[#8b949e] hover:text-white px-1.5 py-0.5 rounded bg-[#161b22] border border-[#30363d]">
            <span>Files</span>
            <ChevronDown className="w-3 h-3" />
          </button>

          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search for files in the project..."
            className="flex-1 bg-transparent text-white placeholder-[#8b949e] focus:outline-none font-sans text-xs"
            autoFocus
          />

          <button
            onClick={() => setIsQuickFileFinderOpen(false)}
            className="p-1 hover:bg-[#21262d] rounded text-[#8b949e] hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Recent Files List */}
        <div className="p-2 space-y-1 max-h-80 overflow-y-auto font-mono text-[11px]">
          <div className="px-2 py-1 text-[10px] uppercase font-sans text-[#8b949e]">Recent Files</div>
          {filtered.map((file) => (
            <div
              key={file.path}
              onClick={() => handleSelect(file.path)}
              className="flex items-center justify-between p-2 rounded-lg hover:bg-[#21262d] cursor-pointer text-[#c9d1d9] hover:text-white transition-colors"
            >
              <div className="flex items-center gap-2 truncate">
                {file.type === 'code' ? (
                  <FileCode className="w-4 h-4 text-blue-400 flex-shrink-0" />
                ) : (
                  <FileText className="w-4 h-4 text-purple-400 flex-shrink-0" />
                )}
                <span className="font-semibold text-white">{file.name}</span>
                <span className="text-[10px] text-[#484f58] truncate">{activeProjectPath}/{file.path}</span>
              </div>
            </div>
          ))}

          {filtered.length === 0 && (
            <div className="p-4 text-center text-[#8b949e]">No files matching "{query}"</div>
          )}
        </div>

        <div className="h-7 px-3 bg-[#0d1117] border-t border-[#30363d] flex items-center justify-between text-[10px] text-[#8b949e] font-sans">
          <span>Press Enter to open</span>
          <span>Esc to close</span>
        </div>
      </div>
    </div>
  );
};
