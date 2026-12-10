import React, { useState, useEffect } from 'react';
import { Search, X, FileCode, FileText, ChevronDown } from 'lucide-react';
import { useWorkspaceStore } from '../../stores/workspaceStore';
import { DesktopBridgeService, FileEntry } from '../../services/desktopBridgeService';

interface QuickFileItem {
  name: string;
  path: string;
  type: 'code' | 'doc';
}

function flattenTree(entries: FileEntry[]): QuickFileItem[] {
  const result: QuickFileItem[] = [];
  for (const entry of entries) {
    if (entry.isDirectory && entry.children) {
      result.push(...flattenTree(entry.children));
    } else if (!entry.isDirectory) {
      const isDoc = /\.(md|txt|json|pdf|csv)$/i.test(entry.name);
      result.push({ name: entry.name, path: entry.path, type: isDoc ? 'doc' : 'code' });
    }
  }
  return result;
}

export const QuickFileFinderModal: React.FC = () => {
  const { 
    isQuickFileFinderOpen, 
    setIsQuickFileFinderOpen, 
    activeProjectPath,
    openFileInEditor,
    openFiles,
    sharedContext,
  } = useWorkspaceStore();

  const [query, setQuery] = useState('');
  const [workspaceFiles, setWorkspaceFiles] = useState<QuickFileItem[]>([]);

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
  }, [isQuickFileFinderOpen, setIsQuickFileFinderOpen]);

  useEffect(() => {
    if (!isQuickFileFinderOpen) return;
    let cancelled = false;

    const loadFiles = async () => {
      const mergedMap = new Map<string, QuickFileItem>();

      openFiles.forEach((f) => {
        mergedMap.set(f.path, {
          name: f.name,
          path: f.path,
          type: /\.(md|txt|json)$/i.test(f.name) ? 'doc' : 'code',
        });
      });

      sharedContext.filesTouched.forEach((f) => {
        const name = f.path.split('/').pop() || f.path;
        if (!mergedMap.has(f.path)) {
          mergedMap.set(f.path, {
            name,
            path: f.path,
            type: /\.(md|txt|json)$/i.test(name) ? 'doc' : 'code',
          });
        }
      });

      const res = await DesktopBridgeService.listDirectory(activeProjectPath, 3);
      if (!cancelled && res.success && res.tree) {
        flattenTree(res.tree).forEach((item) => {
          if (!mergedMap.has(item.path)) {
            mergedMap.set(item.path, item);
          }
        });
      }

      if (!cancelled) {
        setWorkspaceFiles(Array.from(mergedMap.values()));
      }
    };

    loadFiles();
    return () => {
      cancelled = true;
    };
  }, [isQuickFileFinderOpen, activeProjectPath, openFiles, sharedContext.filesTouched]);

  if (!isQuickFileFinderOpen) return null;

  const filtered = workspaceFiles.filter(f =>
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

        {/* Workspace Files List */}
        <div className="p-2 space-y-1 max-h-80 overflow-y-auto font-mono text-[11px]">
          <div className="px-2 py-1 text-[10px] uppercase font-sans text-[#8b949e]">
            Workspace Files ({filtered.length})
          </div>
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
            <div className="p-4 text-center text-[#8b949e]">
              {query
                ? `No files matching "${query}"`
                : 'No files in workspace yet. Open a local folder from the top bar or ask the Coding Agent to create files.'}
            </div>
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
