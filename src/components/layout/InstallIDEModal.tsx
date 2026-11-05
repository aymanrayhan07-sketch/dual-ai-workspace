import React, { useState } from 'react';
import { 
  X, 
  Terminal, 
  Download, 
  Check, 
  ExternalLink, 
  FolderOpen, 
  CheckCircle2, 
  Sparkles,
  Cpu
} from 'lucide-react';
import { useWorkspaceStore } from '../../stores/workspaceStore';
import { DesktopBridgeService } from '../../services/desktopBridgeService';

interface InstallIDEModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const InstallIDEModal: React.FC<InstallIDEModalProps> = ({ isOpen, onClose }) => {
  const { activeProjectPath, activeProjectName, setActiveProject } = useWorkspaceStore();
  const [selectedPath, setSelectedPath] = useState(activeProjectPath);

  if (!isOpen) return null;

  const handleBrowseFolder = async () => {
    const dir = await DesktopBridgeService.openDirectory();
    if (dir) {
      setSelectedPath(dir);
      const parts = dir.replace(/\\/g, '/').split('/').filter(Boolean);
      const name = parts[parts.length - 1] || 'workspace';
      setActiveProject(name, dir);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 select-none">
      <div className="bg-[#1e1f20] border border-[#3c4043] rounded-2xl w-full max-w-lg flex flex-col shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150 text-xs">
        {/* Header */}
        <div className="px-5 py-4 border-b border-[#2e3134] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-blue-400 text-sm">▲</span>
            <h2 className="text-sm font-semibold text-white">Antigravity Workspace & IDE Integration</h2>
          </div>
          <button onClick={onClose} className="p-1 hover:bg-[#282a2d] rounded-lg text-[#9aa0a6] hover:text-white transition-colors">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 space-y-4">
          <div className="space-y-1.5">
            <span className="text-[11px] font-mono uppercase text-[#9aa0a6] block">
              Active Project Workspace
            </span>
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={selectedPath}
                onChange={(e) => setSelectedPath(e.target.value)}
                className="flex-1 bg-[#131314] border border-[#3c4043] rounded-lg px-3 py-1.5 text-xs text-white font-mono focus:outline-none"
              />
              <button
                onClick={handleBrowseFolder}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-[#282a2d] hover:bg-[#34373a] text-white rounded-lg border border-[#3c4043] transition-colors"
              >
                <FolderOpen className="w-3.5 h-3.5 text-blue-400" />
                <span>Browse</span>
              </button>
            </div>
          </div>

          <div className="bg-[#131314] border border-[#2e3134] rounded-xl p-3.5 space-y-2">
            <div className="flex items-center justify-between text-white font-medium">
              <span className="flex items-center gap-1.5">
                <Terminal className="w-3.5 h-3.5 text-emerald-400" /> Local Desktop Environment
              </span>
              <span className="text-[10px] text-emerald-400 bg-emerald-950/70 border border-emerald-800 px-2 py-0.5 rounded font-mono">
                Active
              </span>
            </div>
            <p className="text-[#9aa0a6] text-[11px] leading-relaxed">
              Antigravity runs locally on your machine with direct access to your local project files, terminal processes, and build tools.
            </p>
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-[#2e3134] bg-[#161718] flex items-center justify-end">
          <button
            onClick={onClose}
            className="px-4 py-1.5 bg-blue-600 hover:bg-blue-500 text-white rounded-lg font-medium transition-colors"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
