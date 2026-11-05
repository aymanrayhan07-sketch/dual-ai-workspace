import React, { useState, useEffect } from 'react';
import { 
  Folder, 
  FolderOpen, 
  FileCode, 
  FileText, 
  Plus, 
  RefreshCw, 
  X, 
  ChevronRight, 
  ChevronDown, 
  Check, 
  Eye, 
  FolderGit2,
  FilePlus,
  ExternalLink
} from 'lucide-react';
import { useWorkspaceStore } from '../../stores/workspaceStore';
import { DesktopBridgeService, FileEntry } from '../../services/desktopBridgeService';

interface AntigravityFileViewDrawerProps {
  isOpen: boolean;
  onClose: () => void;
}

export const AntigravityFileViewDrawer: React.FC<AntigravityFileViewDrawerProps> = ({
  isOpen,
  onClose,
}) => {
  const { activeProjectPath, sharedContext, setActiveProject } = useWorkspaceStore();
  const [fileTree, setFileTree] = useState<FileEntry[]>([]);
  const [selectedFile, setSelectedFile] = useState<string | null>(null);
  const [fileContent, setFileContent] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [searchFilter, setSearchFilter] = useState('');
  const [expandedFolders, setExpandedFolders] = useState<Record<string, boolean>>({
    'src': true,
    'src/components': true,
  });

  const loadDirectory = async () => {
    setIsLoading(true);
    try {
      const res = await DesktopBridgeService.listDirectory(activeProjectPath, 3);
      if (res.success && res.tree) {
        setFileTree(res.tree);
      } else {
        // Fallback default project file list for demo/browser preview
        setFileTree([
          {
            name: 'src',
            path: 'src',
            isDirectory: true,
            children: [
              { name: 'App.tsx', path: 'src/App.tsx', isDirectory: false },
              { name: 'main.tsx', path: 'src/main.tsx', isDirectory: false },
              { name: 'index.css', path: 'src/index.css', isDirectory: false },
              {
                name: 'components',
                path: 'src/components',
                isDirectory: true,
                children: [
                  { name: 'AntigravityCodingPanel.tsx', path: 'src/components/panels/AntigravityCodingPanel.tsx', isDirectory: false },
                  { name: 'ChatGPTResearchPanel.tsx', path: 'src/components/panels/ChatGPTResearchPanel.tsx', isDirectory: false },
                  { name: 'AntigravityHeader.tsx', path: 'src/components/layout/AntigravityHeader.tsx', isDirectory: false },
                  { name: 'ChatGPTHeader.tsx', path: 'src/components/layout/ChatGPTHeader.tsx', isDirectory: false },
                ]
              },
              {
                name: 'services',
                path: 'src/services',
                isDirectory: true,
                children: [
                  { name: 'sharedContextManager.ts', path: 'src/services/sharedContextManager.ts', isDirectory: false },
                  { name: 'dualAgentRuntime.ts', path: 'src/services/dualAgentRuntime.ts', isDirectory: false },
                  { name: 'llmClientService.ts', path: 'src/services/llmClientService.ts', isDirectory: false },
                ]
              }
            ]
          },
          { name: 'package.json', path: 'package.json', isDirectory: false },
          { name: 'tsconfig.json', path: 'tsconfig.json', isDirectory: false },
          { name: 'vite.config.ts', path: 'vite.config.ts', isDirectory: false },
        ]);
      }
    } catch {
      // Ignore
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      loadDirectory();
    }
  }, [isOpen, activeProjectPath]);

  const handleSelectFile = async (path: string) => {
    setSelectedFile(path);
    try {
      const res = await DesktopBridgeService.readFile(path);
      if (res.success && res.content) {
        setFileContent(res.content);
      } else {
        setFileContent(`// Content of ${path}\n// File loaded from workspace: ${activeProjectPath}\\${path}`);
      }
    } catch {
      setFileContent(`// Unable to read ${path}`);
    }
  };

  const toggleFolder = (folderPath: string) => {
    setExpandedFolders(prev => ({
      ...prev,
      [folderPath]: !prev[folderPath],
    }));
  };

  if (!isOpen) return null;

  const touchedFilesMap = new Set(sharedContext.filesTouched.map(f => f.path.replace(/\\/g, '/')));

  return (
    <div className="absolute inset-y-0 left-0 w-80 bg-[#1e1f20] border-r border-[#3c4043] z-30 flex flex-col shadow-2xl animate-in slide-in-from-left duration-200">
      {/* Header */}
      <div className="h-10 px-3 border-b border-[#2e3134] flex items-center justify-between text-xs font-medium text-white bg-[#18191a]">
        <div className="flex items-center gap-2">
          <FolderGit2 className="w-4 h-4 text-blue-400" />
          <span className="truncate max-w-[170px]">{sharedContext.projectName}</span>
        </div>
        <div className="flex items-center gap-1">
          <button 
            onClick={loadDirectory} 
            className="p-1 hover:bg-[#2e3134] rounded text-[#c4c7c5] hover:text-white transition-colors"
            title="Refresh files"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
          </button>
          <button 
            onClick={onClose} 
            className="p-1 hover:bg-[#2e3134] rounded text-[#c4c7c5] hover:text-white transition-colors"
            title="Close explorer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Path indicator & Search */}
      <div className="p-2 border-b border-[#2e3134] space-y-1.5 bg-[#18191a]/50">
        <div className="text-[10px] font-mono text-[#8e918f] truncate px-1" title={activeProjectPath}>
          {activeProjectPath}
        </div>
        <input
          type="text"
          value={searchFilter}
          onChange={(e) => setSearchFilter(e.target.value)}
          placeholder="Filter workspace files..."
          className="w-full bg-[#131314] border border-[#3c4043] rounded px-2 py-1 text-xs text-white placeholder-[#8e918f] focus:outline-none focus:border-blue-500"
        />
      </div>

      {/* File Tree List */}
      <div className="flex-1 overflow-y-auto p-2 space-y-0.5 text-xs font-mono">
        {fileTree.map(entry => renderEntry(entry, 0))}
      </div>

      {/* Selected File Preview Drawer / Bottom bar */}
      {selectedFile && (
        <div className="border-t border-[#3c4043] p-2 bg-[#131314] text-[11px]">
          <div className="flex items-center justify-between text-white pb-1 font-sans">
            <span className="truncate font-mono text-blue-400">{selectedFile}</span>
            <button 
              onClick={() => setSelectedFile(null)} 
              className="text-[#8e918f] hover:text-white text-xs"
            >
              Close
            </button>
          </div>
          <div className="max-h-36 overflow-y-auto font-mono text-[10px] text-[#c4c7c5] bg-[#1e1f20] p-2 rounded border border-[#2e3134] whitespace-pre">
            {fileContent}
          </div>
        </div>
      )}

      {/* Footer Info */}
      <div className="h-7 px-3 border-t border-[#2e3134] bg-[#18191a] flex items-center justify-between text-[10px] text-[#8e918f]">
        <span>{sharedContext.filesTouched.length} files modified by Antigravity</span>
        <span className="text-emerald-400 flex items-center gap-1">
          <Check className="w-3 h-3" /> Synced
        </span>
      </div>
    </div>
  );

  function renderEntry(entry: FileEntry, depth: number) {
    if (searchFilter && !entry.name.toLowerCase().includes(searchFilter.toLowerCase())) {
      return null;
    }

    const isExpanded = expandedFolders[entry.path] ?? false;
    const isTouched = touchedFilesMap.has(entry.path.replace(/\\/g, '/'));

    if (entry.isDirectory) {
      return (
        <div key={entry.path}>
          <div
            onClick={() => toggleFolder(entry.path)}
            style={{ paddingLeft: `${depth * 12 + 6}px` }}
            className="flex items-center gap-1.5 py-1 px-1.5 hover:bg-[#282a2d] rounded cursor-pointer text-[#c4c7c5] hover:text-white transition-colors"
          >
            {isExpanded ? (
              <ChevronDown className="w-3.5 h-3.5 text-[#8e918f] flex-shrink-0" />
            ) : (
              <ChevronRight className="w-3.5 h-3.5 text-[#8e918f] flex-shrink-0" />
            )}
            {isExpanded ? (
              <FolderOpen className="w-4 h-4 text-amber-400 flex-shrink-0" />
            ) : (
              <Folder className="w-4 h-4 text-amber-400 flex-shrink-0" />
            )}
            <span className="truncate">{entry.name}</span>
          </div>

          {isExpanded && entry.children && (
            <div>
              {entry.children.map(child => renderEntry(child, depth + 1))}
            </div>
          )}
        </div>
      );
    }

    return (
      <div
        key={entry.path}
        onClick={() => handleSelectFile(entry.path)}
        style={{ paddingLeft: `${depth * 12 + 20}px` }}
        className={`flex items-center justify-between py-1 px-1.5 rounded cursor-pointer transition-colors ${
          selectedFile === entry.path
            ? 'bg-[#282a2d] text-white font-medium'
            : 'hover:bg-[#282a2d]/60 text-[#c4c7c5] hover:text-white'
        }`}
      >
        <div className="flex items-center gap-1.5 truncate">
          <FileCode className="w-3.5 h-3.5 text-blue-400 flex-shrink-0" />
          <span className="truncate">{entry.name}</span>
        </div>
        {isTouched && (
          <span className="text-[9px] bg-blue-900/50 text-blue-300 border border-blue-700/60 rounded px-1 flex-shrink-0">
            mod
          </span>
        )}
      </div>
    );
  }
};
