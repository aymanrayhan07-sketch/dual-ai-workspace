import React, { useState } from 'react';
import { 
  Plus, 
  MessageSquare, 
  Search, 
  FolderGit2, 
  Cpu, 
  Sparkles, 
  Settings, 
  MoreVertical, 
  Pencil, 
  Archive, 
  Trash2, 
  ChevronRight, 
  ChevronDown, 
  Check, 
  X,
  Layers
} from 'lucide-react';
import { useWorkspaceStore } from '../../stores/workspaceStore';
import { ConversationSession } from '../../types';

interface CodingAgentSidebarProps {
  onOpenSettings: () => void;
}

export const CodingAgentSidebar: React.FC<CodingAgentSidebarProps> = ({
  onOpenSettings,
}) => {
  const { 
    isLeftSidebarOpen, 
    setIsLeftSidebarOpen, 
    coderSessions, 
    activeCoderSessionId, 
    switchCoderSession, 
    createCoderSession, 
    renameCoderSession, 
    deleteCoderSession, 
    archiveCoderSession,
    activeProjectName,
    activeProjectPath,
    sharedContext
  } = useWorkspaceStore();

  const [searchQuery, setSearchQuery] = useState('');
  const [editingSessionId, setEditingSessionId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [activeMenuSessionId, setActiveMenuSessionId] = useState<string | null>(null);
  const [showArchived, setShowArchived] = useState(false);

  if (!isLeftSidebarOpen) return null;

  const handleStartRename = (session: ConversationSession, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingSessionId(session.id);
    setEditTitle(session.title);
    setActiveMenuSessionId(null);
  };

  const handleSaveRename = (id: string) => {
    if (editTitle.trim()) {
      renameCoderSession(id, editTitle.trim());
    }
    setEditingSessionId(null);
  };

  const formatTimestamp = (ts: number) => {
    const diffMs = Date.now() - ts;
    const mins = Math.floor(diffMs / 60000);
    if (mins < 60) return `${mins}m`;
    const hours = Math.floor(mins / 60);
    if (hours < 24) return `${hours}h`;
    const days = Math.floor(hours / 24);
    if (days < 30) return `${days}d`;
    const months = Math.floor(days / 30);
    return `${months}mo`;
  };

  const activeSessions = coderSessions.filter(s => !s.isArchived);
  const archivedSessions = coderSessions.filter(s => s.isArchived);

  const filteredSessions = activeSessions.filter(s =>
    s.title.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="w-60 bg-[#090b0e] border-r border-[#21262d] flex flex-col h-full flex-shrink-0 select-none text-xs font-sans text-[#c9d1d9] z-20 animate-in slide-in-from-left-2 duration-150">
      {/* 1. Header & Primary Action Button */}
      <div className="p-3 border-b border-[#21262d] space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-semibold tracking-wider uppercase text-[#8b949e]">
            Coding Workspace
          </span>
          <button
            onClick={() => setIsLeftSidebarOpen(false)}
            className="p-1 hover:bg-[#161b22] rounded text-[#8b949e] hover:text-white"
            title="Collapse Sidebar"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Primary Action Button: + New Conversation */}
        <button
          onClick={createCoderSession}
          className="w-full py-2 px-3 rounded-lg bg-[#161b22] hover:bg-[#21262d] border border-[#30363d] text-white flex items-center justify-center gap-2 font-medium transition-colors shadow-sm"
        >
          <Plus className="w-4 h-4 text-blue-400" />
          <span>New Conversation</span>
        </button>
      </div>

      {/* 2. Standard Navigation Sections (Automations, Customizations, Projects) */}
      <div className="py-2 border-b border-[#21262d] space-y-0.5 px-2">
        <div className="flex items-center gap-2 px-2.5 py-1.5 rounded hover:bg-[#161b22] cursor-pointer text-[#8b949e] hover:text-white transition-colors">
          <Cpu className="w-3.5 h-3.5 text-amber-400" />
          <span>Automations</span>
        </div>
        <div className="flex items-center gap-2 px-2.5 py-1.5 rounded hover:bg-[#161b22] cursor-pointer text-[#8b949e] hover:text-white transition-colors">
          <Sparkles className="w-3.5 h-3.5 text-purple-400" />
          <span>Customizations</span>
        </div>
        <div className="flex items-center justify-between px-2.5 py-1.5 rounded hover:bg-[#161b22] cursor-pointer text-[#8b949e] hover:text-white transition-colors">
          <div className="flex items-center gap-2 truncate">
            <FolderGit2 className="w-3.5 h-3.5 text-blue-400 flex-shrink-0" />
            <span className="truncate">{activeProjectName}</span>
          </div>
          <ChevronRight className="w-3.5 h-3.5 flex-shrink-0 text-[#484f58]" />
        </div>
      </div>

      {/* 3. Search Bar for Conversations */}
      <div className="p-2 border-b border-[#21262d]">
        <div className="flex items-center gap-1.5 bg-[#161b22] border border-[#30363d] rounded-md px-2 py-1">
          <Search className="w-3.5 h-3.5 text-[#8b949e]" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search conversations..."
            className="bg-transparent text-xs text-white placeholder-[#8b949e] focus:outline-none w-full font-sans"
          />
        </div>
      </div>

      {/* 4. Conversations List */}
      <div className="flex-1 overflow-y-auto p-2 space-y-0.5">
        <div className="flex items-center justify-between px-2 py-1 text-[10px] uppercase font-mono tracking-wider text-[#8b949e]">
          <span>Conversations ({filteredSessions.length})</span>
          <button onClick={createCoderSession} className="hover:text-white" title="New Session">
            <Plus className="w-3 h-3" />
          </button>
        </div>

        {filteredSessions.map((session) => {
          const isActive = session.id === activeCoderSessionId;
          const isMenuOpen = activeMenuSessionId === session.id;

          return (
            <div
              key={session.id}
              onClick={() => switchCoderSession(session.id)}
              className={`group relative flex items-center justify-between px-2.5 py-1.5 rounded-lg cursor-pointer transition-colors ${
                isActive
                  ? 'bg-[#161b22] text-white font-medium border border-[#30363d]'
                  : 'hover:bg-[#161b22]/70 text-[#8b949e] hover:text-[#c9d1d9]'
              }`}
            >
              {editingSessionId === session.id ? (
                <div className="flex items-center gap-1 w-full" onClick={(e) => e.stopPropagation()}>
                  <input
                    type="text"
                    value={editTitle}
                    onChange={(e) => setEditTitle(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleSaveRename(session.id);
                      if (e.key === 'Escape') setEditingSessionId(null);
                    }}
                    className="w-full bg-[#0d1117] border border-blue-500 rounded px-1.5 py-0.5 text-xs text-white focus:outline-none"
                    autoFocus
                  />
                  <button onClick={() => handleSaveRename(session.id)} className="p-0.5 text-emerald-400">
                    <Check className="w-3 h-3" />
                  </button>
                  <button onClick={() => setEditingSessionId(null)} className="p-0.5 text-[#8b949e]">
                    <X className="w-3 h-3" />
                  </button>
                </div>
              ) : (
                <>
                  <div className="flex items-center gap-2 truncate pr-1">
                    <MessageSquare className={`w-3.5 h-3.5 flex-shrink-0 ${isActive ? 'text-blue-400' : 'text-[#8b949e]'}`} />
                    <span className="truncate">{session.title}</span>
                  </div>

                  <div className="flex items-center gap-1 flex-shrink-0">
                    <span className="text-[10px] text-[#484f58] font-mono group-hover:hidden">
                      {formatTimestamp(session.createdAt)}
                    </span>

                    {/* Actions Menu Trigger */}
                    <div className="relative">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setActiveMenuSessionId(isMenuOpen ? null : session.id);
                        }}
                        className="p-1 rounded hover:bg-[#21262d] text-[#8b949e] hover:text-white hidden group-hover:block"
                        title="Options"
                      >
                        <MoreVertical className="w-3 h-3" />
                      </button>

                      {isMenuOpen && (
                        <>
                          <div className="fixed inset-0 z-40" onClick={(e) => { e.stopPropagation(); setActiveMenuSessionId(null); }} />
                          <div className="absolute right-0 top-full mt-1 w-32 bg-[#161b22] border border-[#30363d] rounded-lg shadow-xl py-1 z-50 text-xs">
                            <button
                              onClick={(e) => handleStartRename(session, e)}
                              className="w-full text-left px-2.5 py-1 hover:bg-[#21262d] flex items-center gap-2"
                            >
                              <Pencil className="w-3 h-3 text-blue-400" />
                              <span>Rename</span>
                            </button>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                archiveCoderSession(session.id);
                                setActiveMenuSessionId(null);
                              }}
                              className="w-full text-left px-2.5 py-1 hover:bg-[#21262d] flex items-center gap-2"
                            >
                              <Archive className="w-3 h-3 text-amber-400" />
                              <span>Archive</span>
                            </button>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                deleteCoderSession(session.id);
                                setActiveMenuSessionId(null);
                              }}
                              className="w-full text-left px-2.5 py-1 hover:bg-[#21262d] text-rose-400 flex items-center gap-2"
                            >
                              <Trash2 className="w-3 h-3" />
                              <span>Delete</span>
                            </button>
                          </div>
                        </>
                      )}
                    </div>
                  </div>
                </>
              )}
            </div>
          );
        })}

        {/* Archived Sessions Accordion */}
        {archivedSessions.length > 0 && (
          <div className="pt-3 border-t border-[#21262d]">
            <button
              onClick={() => setShowArchived(!showArchived)}
              className="w-full flex items-center justify-between px-2 py-1 text-[11px] text-[#8b949e] hover:text-white"
            >
              <span className="flex items-center gap-1.5">
                <Archive className="w-3 h-3" />
                <span>Archived ({archivedSessions.length})</span>
              </span>
              {showArchived ? <ChevronDown className="w-3 h-3" /> : <ChevronRight className="w-3 h-3" />}
            </button>

            {showArchived && (
              <div className="space-y-0.5 pt-1 pl-2">
                {archivedSessions.map((session) => (
                  <div
                    key={session.id}
                    onClick={() => switchCoderSession(session.id)}
                    className="flex items-center justify-between px-2 py-1 rounded hover:bg-[#161b22] text-[#8b949e] hover:text-white cursor-pointer"
                  >
                    <span className="truncate">{session.title}</span>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        archiveCoderSession(session.id);
                      }}
                      className="text-[10px] text-blue-400 hover:underline"
                    >
                      Unarchive
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* 5. Bottom Settings Button */}
      <div className="p-2 border-t border-[#21262d]">
        <button
          onClick={onOpenSettings}
          className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded hover:bg-[#161b22] text-[#8b949e] hover:text-white transition-colors"
        >
          <Settings className="w-3.5 h-3.5" />
          <span>Settings</span>
        </button>
      </div>
    </div>
  );
};
