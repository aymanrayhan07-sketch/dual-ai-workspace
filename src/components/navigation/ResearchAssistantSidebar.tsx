import React, { useState, useEffect } from 'react';
import { 
  Plus, 
  MessageSquare, 
  Search, 
  Image as ImageIcon, 
  Sparkles, 
  MoreVertical, 
  Pencil, 
  Archive, 
  Trash2, 
  ChevronRight, 
  ChevronDown, 
  Check, 
  X,
  Layers,
  SlidersHorizontal,
  User as UserIcon
} from 'lucide-react';
import { useWorkspaceStore } from '../../stores/workspaceStore';
import { ConversationSession } from '../../types';
import { CloudStorageService } from '../../services/cloudStorageService';
import { User } from '@supabase/supabase-js';

interface ResearchAssistantSidebarProps {
  onOpenAuth: () => void;
  onOpenContextInspector?: () => void;
  onTriggerImageUpload?: () => void;
}

export const ResearchAssistantSidebar: React.FC<ResearchAssistantSidebarProps> = ({
  onOpenAuth,
  onOpenContextInspector,
  onTriggerImageUpload,
}) => {
  const { 
    isRightSidebarOpen, 
    setIsRightSidebarOpen, 
    researchSessions, 
    activeResearchSessionId, 
    switchResearchSession, 
    createResearchSession, 
    renameResearchSession, 
    deleteResearchSession, 
    archiveResearchSession,
    sharedContext
  } = useWorkspaceStore();

  const [searchQuery, setSearchQuery] = useState('');
  const [editingSessionId, setEditingSessionId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [activeMenuSessionId, setActiveMenuSessionId] = useState<string | null>(null);
  const [showArchived, setShowArchived] = useState(false);
  const [showSearch, setShowSearch] = useState(true);
  const [currentUser, setCurrentUser] = useState<User | null>(null);

  useEffect(() => {
    CloudStorageService.getCurrentUser().then(setCurrentUser);
    const unsub = CloudStorageService.onAuthStateChange(setCurrentUser);
    return () => unsub();
  }, []);

  if (!isRightSidebarOpen) return null;

  const handleStartRename = (session: ConversationSession, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingSessionId(session.id);
    setEditTitle(session.title);
    setActiveMenuSessionId(null);
  };

  const handleSaveRename = (id: string) => {
    if (editTitle.trim()) {
      renameResearchSession(id, editTitle.trim());
    }
    setEditingSessionId(null);
  };

  const activeSessions = researchSessions.filter(s => !s.isArchived);
  const archivedSessions = researchSessions.filter(s => s.isArchived);

  const filteredSessions = activeSessions.filter(s =>
    s.title.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="w-60 bg-[#090a0f] border-r border-white/[0.08] flex flex-col h-full flex-shrink-0 select-none text-xs font-sans text-zinc-300 z-20 animate-in slide-in-from-left-2 duration-150">
      {/* 1. Header & Collapse */}
      <div className="p-3 border-b border-white/[0.06] space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-semibold tracking-wider uppercase text-zinc-500">
            Research Assistant
          </span>
          <div className="flex items-center gap-1">
            <button
              onClick={() => setShowSearch(!showSearch)}
              className="p-1 hover:bg-white/[0.06] rounded-lg text-zinc-500 hover:text-white transition-colors"
              title="Toggle Search"
            >
              <Search className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => setIsRightSidebarOpen(false)}
              className="p-1 hover:bg-white/[0.06] rounded-lg text-zinc-500 hover:text-white transition-colors"
              title="Collapse Sidebar"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* New Chat Primary Button */}
        <button
          onClick={createResearchSession}
          className="w-full py-2 px-3 rounded-xl bg-zinc-900/90 hover:bg-zinc-800 border border-white/[0.08] text-white flex items-center justify-center gap-2 font-medium transition-all shadow-sm group"
        >
          <Plus className="w-4 h-4 text-purple-400 group-hover:rotate-90 transition-transform" />
          <span>New Chat</span>
        </button>
      </div>

      {/* 2. Secondary Navigation (Images, Projects) */}
      <div className="py-2 border-b border-white/[0.06] space-y-0.5 px-2">
        <button
          onClick={onTriggerImageUpload}
          className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg hover:bg-white/[0.04] text-zinc-400 hover:text-white transition-colors text-left"
          title="Attach or inspect screenshot/image"
        >
          <ImageIcon className="w-3.5 h-3.5 text-blue-400" />
          <span>Images</span>
        </button>
        <button
          onClick={onOpenContextInspector}
          className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg hover:bg-white/[0.04] text-zinc-400 hover:text-white transition-colors text-left"
          title="Inspect shared project context & touched files"
        >
          <div className="flex items-center gap-2 truncate">
            <Layers className="w-3.5 h-3.5 text-purple-400 flex-shrink-0" />
            <span className="truncate">Projects</span>
          </div>
          <span className="text-[10px] text-zinc-600 font-mono">1 active</span>
        </button>
      </div>

      {/* 3. Search Bar */}
      {showSearch && (
        <div className="p-2 border-b border-[#21262d]">
          <div className="flex items-center gap-1.5 bg-[#161b22] border border-[#30363d] rounded-md px-2 py-1">
            <Search className="w-3.5 h-3.5 text-[#8b949e]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search chats..."
              className="bg-transparent text-xs text-white placeholder-[#8b949e] focus:outline-none w-full font-sans"
            />
          </div>
        </div>
      )}

      {/* 4. Recents / Conversation History */}
      <div className="flex-1 overflow-y-auto p-2 space-y-0.5">
        <div className="flex items-center justify-between px-2 py-1 text-[10px] uppercase font-mono tracking-wider text-zinc-500">
          <span>Recents ({filteredSessions.length})</span>
          <button onClick={createResearchSession} className="hover:text-white transition-colors" title="New Chat">
            <Plus className="w-3 h-3" />
          </button>
        </div>

        {filteredSessions.map((session) => {
          const isActive = session.id === activeResearchSessionId;
          const isMenuOpen = activeMenuSessionId === session.id;

          return (
            <div
              key={session.id}
              onClick={() => switchResearchSession(session.id)}
              className={`group relative flex items-center justify-between px-2.5 py-1.5 rounded-xl cursor-pointer transition-all ${
                isActive
                  ? 'bg-zinc-900/90 text-white font-medium border border-white/[0.08] shadow-sm'
                  : 'hover:bg-white/[0.04] text-zinc-400 hover:text-zinc-200'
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
                    className="w-full bg-[#0d1117] border border-purple-500 rounded px-1.5 py-0.5 text-xs text-white focus:outline-none"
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
                    <MessageSquare className={`w-3.5 h-3.5 flex-shrink-0 ${isActive ? 'text-purple-400' : 'text-[#8b949e]'}`} />
                    <span className="truncate">{session.title}</span>
                  </div>

                  <div className="flex items-center gap-1 flex-shrink-0">
                    {/* Action Menu Trigger */}
                    <div className="relative">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setActiveMenuSessionId(isMenuOpen ? null : session.id);
                        }}
                        className="p-1 rounded-md hover:bg-white/[0.08] text-zinc-400 hover:text-white hidden group-hover:block transition-colors"
                        title="Options"
                      >
                        <MoreVertical className="w-3 h-3" />
                      </button>

                      {isMenuOpen && (
                        <>
                          <div className="fixed inset-0 z-40" onClick={(e) => { e.stopPropagation(); setActiveMenuSessionId(null); }} />
                          <div className="absolute right-0 top-full mt-1.5 w-36 bg-[#12131a] border border-white/[0.1] rounded-xl shadow-2xl py-1 z-50 text-xs text-zinc-300 backdrop-blur-xl">
                            <button
                              onClick={(e) => handleStartRename(session, e)}
                              className="w-full text-left px-2.5 py-1.5 hover:bg-white/[0.06] flex items-center gap-2 transition-colors"
                            >
                              <Pencil className="w-3 h-3 text-purple-400" />
                              <span>Rename</span>
                            </button>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                archiveResearchSession(session.id);
                                setActiveMenuSessionId(null);
                              }}
                              className="w-full text-left px-2.5 py-1.5 hover:bg-white/[0.06] flex items-center gap-2 transition-colors"
                            >
                              <Archive className="w-3 h-3 text-amber-400" />
                              <span>Archive</span>
                            </button>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                deleteResearchSession(session.id);
                                setActiveMenuSessionId(null);
                              }}
                              className="w-full text-left px-2.5 py-1.5 hover:bg-rose-500/10 text-rose-400 flex items-center gap-2 transition-colors"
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

        {/* Archived Section */}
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
                    onClick={() => switchResearchSession(session.id)}
                    className="flex items-center justify-between px-2 py-1 rounded hover:bg-[#161b22] text-[#8b949e] hover:text-white cursor-pointer"
                  >
                    <span className="truncate">{session.title}</span>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        archiveResearchSession(session.id);
                      }}
                      className="text-[10px] text-purple-400 hover:underline"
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

      {/* 5. User Account Profile Footer */}
      <div className="p-3 border-t border-[#21262d] flex items-center justify-between bg-[#0a0c10]">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-7 h-7 rounded-full bg-gradient-to-tr from-purple-600 to-indigo-600 flex items-center justify-center text-white font-bold text-xs shadow-sm flex-shrink-0">
            {currentUser?.email ? currentUser.email[0].toUpperCase() : <UserIcon className="w-3.5 h-3.5" />}
          </div>
          <div className="truncate">
            <div className="text-xs font-semibold text-white truncate max-w-[105px]">
              {currentUser?.email ? currentUser.email.split('@')[0] : 'Local Workspace'}
            </div>
            <div className="text-[10px] text-[#8b949e]">
              {currentUser ? 'Cloud Connected' : 'BYOK Ready'}
            </div>
          </div>
        </div>

        <button
          onClick={onOpenAuth}
          className="px-2.5 py-1 bg-[#161b22] hover:bg-[#21262d] border border-[#30363d] rounded-full text-[11px] text-[#c9d1d9] hover:text-white transition-colors flex-shrink-0"
        >
          {currentUser ? 'Synced' : 'Cloud Sync'}
        </button>
      </div>
    </div>
  );
};
