import React, { useState } from 'react';
import { 
  ChevronLeft, 
  ChevronRight, 
  MoreVertical, 
  PanelLeft, 
  PanelRight, 
  Minus, 
  Square, 
  X,
  FolderGit2,
  Settings,
  Code2,
  Terminal,
  FileCode,
  Check
} from 'lucide-react';
import { useWorkspaceStore } from '../../stores/workspaceStore';

interface AntigravityHeaderProps {
  onToggleFileView: () => void;
  onToggleTerminal: () => void;
  onToggleIDEModal: () => void;
  onOpenSettings: () => void;
}

export const AntigravityHeader: React.FC<AntigravityHeaderProps> = ({
  onToggleFileView,
  onToggleTerminal,
  onToggleIDEModal,
  onOpenSettings,
}) => {
  const { activeProjectName, activeProjectPath, setActiveProject } = useWorkspaceStore();
  const [isEditingTitle, setIsEditingTitle] = useState(false);
  const [tempTitle, setTempTitle] = useState(activeProjectName);
  const [activeMenu, setActiveMenu] = useState<'file' | 'view' | 'window' | 'more' | null>(null);

  const handleSaveTitle = () => {
    setIsEditingTitle(false);
    if (tempTitle.trim()) {
      setActiveProject(tempTitle.trim(), activeProjectPath);
    }
  };

  return (
    <div className="bg-[#1e1f20] text-[#c4c7c5] select-none flex-shrink-0 border-b border-[#2e3134] relative">
      {/* 1. Native Windows Titlebar */}
      <div className="h-7 px-3 flex items-center justify-between text-[11px] font-sans border-b border-[#282a2d]">
        <div className="flex items-center gap-3 text-[#e3e3e3] relative">
          <span className="font-medium text-white flex items-center gap-1.5 mr-1">
            <span className="text-white text-xs">▲</span> Antigravity
          </span>

          {/* File Menu */}
          <div className="relative">
            <button
              onClick={() => setActiveMenu(activeMenu === 'file' ? null : 'file')}
              className="hover:text-white px-1.5 py-0.5 rounded hover:bg-[#282a2d] transition-colors"
            >
              File
            </button>
            {activeMenu === 'file' && (
              <>
                <div className="fixed inset-0 z-40" onClick={() => setActiveMenu(null)} />
                <div className="absolute top-full left-0 mt-1 w-48 bg-[#1e1f20] border border-[#3c4043] rounded-lg shadow-2xl py-1 text-xs text-[#c4c7c5] z-50">
                  <button 
                    onClick={() => { onToggleIDEModal(); setActiveMenu(null); }}
                    className="w-full text-left px-3 py-1.5 hover:bg-[#282a2d] hover:text-white flex items-center gap-2"
                  >
                    <FolderGit2 className="w-3.5 h-3.5 text-blue-400" />
                    <span>Open Project Folder...</span>
                  </button>
                  <button 
                    onClick={() => { onOpenSettings(); setActiveMenu(null); }}
                    className="w-full text-left px-3 py-1.5 hover:bg-[#282a2d] hover:text-white flex items-center gap-2"
                  >
                    <Settings className="w-3.5 h-3.5 text-purple-400" />
                    <span>Workspace Settings</span>
                  </button>
                  <div className="border-t border-[#2e3134] my-1" />
                  <button 
                    onClick={() => { window.close(); }}
                    className="w-full text-left px-3 py-1.5 hover:bg-[#282a2d] hover:text-rose-400"
                  >
                    Exit Antigravity
                  </button>
                </div>
              </>
            )}
          </div>

          {/* View Menu */}
          <div className="relative">
            <button
              onClick={() => setActiveMenu(activeMenu === 'view' ? null : 'view')}
              className="hover:text-white px-1.5 py-0.5 rounded hover:bg-[#282a2d] transition-colors"
            >
              View
            </button>
            {activeMenu === 'view' && (
              <>
                <div className="fixed inset-0 z-40" onClick={() => setActiveMenu(null)} />
                <div className="absolute top-full left-0 mt-1 w-52 bg-[#1e1f20] border border-[#3c4043] rounded-lg shadow-2xl py-1 text-xs text-[#c4c7c5] z-50">
                  <button 
                    onClick={() => { onToggleFileView(); setActiveMenu(null); }}
                    className="w-full text-left px-3 py-1.5 hover:bg-[#282a2d] hover:text-white flex items-center justify-between"
                  >
                    <span className="flex items-center gap-2">
                      <FileCode className="w-3.5 h-3.5 text-blue-400" />
                      <span>Toggle File View</span>
                    </span>
                    <span className="text-[10px] text-[#8e918f] font-mono">Ctrl+B</span>
                  </button>
                  <button 
                    onClick={() => { onToggleTerminal(); setActiveMenu(null); }}
                    className="w-full text-left px-3 py-1.5 hover:bg-[#282a2d] hover:text-white flex items-center justify-between"
                  >
                    <span className="flex items-center gap-2">
                      <Terminal className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Toggle Terminal</span>
                    </span>
                    <span className="text-[10px] text-[#8e918f] font-mono">Ctrl+`</span>
                  </button>
                </div>
              </>
            )}
          </div>

          {/* Window Menu */}
          <div className="relative">
            <button
              onClick={() => setActiveMenu(activeMenu === 'window' ? null : 'window')}
              className="hover:text-white px-1.5 py-0.5 rounded hover:bg-[#282a2d] transition-colors"
            >
              Window
            </button>
            {activeMenu === 'window' && (
              <>
                <div className="fixed inset-0 z-40" onClick={() => setActiveMenu(null)} />
                <div className="absolute top-full left-0 mt-1 w-44 bg-[#1e1f20] border border-[#3c4043] rounded-lg shadow-2xl py-1 text-xs text-[#c4c7c5] z-50">
                  <button 
                    onClick={() => setActiveMenu(null)}
                    className="w-full text-left px-3 py-1.5 hover:bg-[#282a2d] hover:text-white"
                  >
                    Split View (50 / 50)
                  </button>
                  <button 
                    onClick={() => setActiveMenu(null)}
                    className="w-full text-left px-3 py-1.5 hover:bg-[#282a2d] hover:text-white"
                  >
                    Focus Coding Agent
                  </button>
                </div>
              </>
            )}
          </div>
        </div>

        {/* Windows Window Controls */}
        <div className="flex items-center">
          <button 
            onClick={() => {}}
            className="w-8 h-7 flex items-center justify-center hover:bg-[#2e3134] text-[#c4c7c5] hover:text-white transition-colors"
          >
            <Minus className="w-3 h-3" />
          </button>
          <button 
            onClick={() => {}}
            className="w-8 h-7 flex items-center justify-center hover:bg-[#2e3134] text-[#c4c7c5] hover:text-white transition-colors"
          >
            <Square className="w-2.5 h-2.5" />
          </button>
          <button 
            onClick={() => {}}
            className="w-8 h-7 flex items-center justify-center hover:bg-rose-600 text-[#c4c7c5] hover:text-white transition-colors"
          >
            <X className="w-3 h-3" />
          </button>
        </div>
      </div>

      {/* 2. Main Navigation Toolbar matching exact screenshot */}
      <div className="h-10 px-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          {/* Antigravity Logo Icon */}
          <div className="w-5 h-5 flex items-center justify-center text-white font-bold text-xs">
            ▲
          </div>

          {/* Left Sidebar Toggle (Toggles File View Explorer) */}
          <button 
            onClick={onToggleFileView}
            className="p-1 hover:bg-[#2e3134] rounded text-[#c4c7c5] hover:text-white transition-colors"
            title="Toggle File View Window"
          >
            <PanelLeft className="w-4 h-4" />
          </button>

          {/* Navigation Arrows */}
          <div className="flex items-center gap-0.5 text-[#8e918f]">
            <button className="p-0.5 hover:text-white transition-colors">
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            <button className="p-0.5 text-[#5f6368] cursor-default">
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Workspace Title Pill: "BuildBridge AI Workspace Prototype" */}
          {isEditingTitle ? (
            <input
              type="text"
              value={tempTitle}
              onChange={(e) => setTempTitle(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleSaveTitle();
                if (e.key === 'Escape') setIsEditingTitle(false);
              }}
              onBlur={handleSaveTitle}
              className="bg-[#131314] border border-blue-500 rounded px-2 py-0.5 text-xs text-white font-sans focus:outline-none w-64"
              autoFocus
            />
          ) : (
            <span
              onClick={() => { setTempTitle(activeProjectName); setIsEditingTitle(true); }}
              title="Click to rename workspace title"
              className="text-xs text-[#e3e3e3] font-normal hover:text-white cursor-pointer px-1.5 py-0.5 rounded hover:bg-[#282a2d] transition-colors truncate max-w-[280px]"
            >
              {activeProjectName}
            </span>
          )}
        </div>

        {/* Right Toolbar Actions */}
        <div className="flex items-center gap-2">
          {/* Three vertical dots menu */}
          <button 
            onClick={() => onOpenSettings()}
            className="p-1 hover:bg-[#2e3134] rounded text-[#c4c7c5] hover:text-white transition-colors"
            title="Project Options &amp; API Keys"
          >
            <MoreVertical className="w-3.5 h-3.5" />
          </button>

          {/* "▲ Install IDE" Action Pill */}
          <button
            onClick={onToggleIDEModal}
            className="flex items-center gap-1.5 px-2.5 py-1 bg-[#131314] hover:bg-[#282a2d] border border-[#3c4043] rounded-md text-xs text-white transition-colors shadow-sm"
          >
            <span className="text-blue-400 text-xs">▲</span>
            <span className="text-[11px] font-medium">Install IDE</span>
          </button>

          {/* Right Panel Toggle (Toggles Terminal / Activity Drawer) */}
          <button 
            onClick={onToggleTerminal}
            className="p-1 hover:bg-[#2e3134] rounded text-[#c4c7c5] hover:text-white transition-colors"
            title="Toggle Terminal Drawer"
          >
            <PanelRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
