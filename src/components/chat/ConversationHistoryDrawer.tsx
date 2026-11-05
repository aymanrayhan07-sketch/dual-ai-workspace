import React, { useState } from 'react';
import { 
  History, 
  Plus, 
  Trash2, 
  MessageSquare, 
  X, 
  Search, 
  Clock, 
  Bot, 
  Compass, 
  Sparkles 
} from 'lucide-react';
import { ConversationSession } from '../../types';

interface ConversationHistoryDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  panelType: 'coding_agent' | 'research_assistant';
  sessions: ConversationSession[];
  activeSessionId: string;
  onSelectSession: (id: string) => void;
  onCreateSession: () => void;
  onDeleteSession: (id: string) => void;
}

export const ConversationHistoryDrawer: React.FC<ConversationHistoryDrawerProps> = ({
  isOpen,
  onClose,
  panelType,
  sessions,
  activeSessionId,
  onSelectSession,
  onCreateSession,
  onDeleteSession,
}) => {
  const [search, setSearch] = useState('');

  if (!isOpen) return null;

  const isCoder = panelType === 'coding_agent';
  const panelName = isCoder ? 'Coding Agent' : 'Research Assistant';

  const filteredSessions = sessions.filter((s) =>
    s.title.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <>
      <div 
        className="fixed inset-0 z-40 bg-black/50 backdrop-blur-[1px]"
        onClick={onClose}
      />

      <div className="absolute top-0 bottom-0 left-0 z-50 w-72 bg-[#161b22] border-r border-[#30363d] shadow-2xl flex flex-col text-xs animate-in slide-in-from-left duration-150">
        {/* Drawer Header */}
        <div className="p-3 border-b border-[#21262d] bg-[#0d1117] flex items-center justify-between">
          <div className="flex items-center gap-2">
            {isCoder ? (
              <Bot className="w-4 h-4 text-blue-400" />
            ) : (
              <Compass className="w-4 h-4 text-purple-400" />
            )}
            <span className="font-semibold text-white">
              {panelName} History
            </span>
          </div>

          <div className="flex items-center gap-1">
            <button
              onClick={onCreateSession}
              className="p-1 hover:bg-[#21262d] text-blue-400 hover:text-blue-300 rounded transition-colors"
              title="New Conversation Session"
            >
              <Plus className="w-4 h-4" />
            </button>
            <button
              onClick={onClose}
              className="p-1 hover:bg-[#21262d] text-[#8b949e] hover:text-white rounded transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Search */}
        <div className="p-2 border-b border-[#21262d] bg-[#161b22]">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-[#8b949e] absolute left-2.5 top-2" />
            <input
              type="text"
              placeholder="Search conversations..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full bg-[#0d1117] border border-[#30363d] focus:border-blue-500 rounded pl-8 pr-2.5 py-1 text-xs text-white placeholder-[#6e7681] focus:outline-none font-sans"
            />
          </div>
        </div>

        {/* Sessions List */}
        <div className="flex-1 overflow-y-auto p-2 space-y-1">
          {filteredSessions.length === 0 ? (
            <div className="p-6 text-center text-[#8b949e] font-mono text-[11px]">
              No sessions found. Click "+" to start a new conversation.
            </div>
          ) : (
            filteredSessions.map((session) => {
              const isActive = session.id === activeSessionId;

              return (
                <div
                  key={session.id}
                  className={`group flex items-center justify-between p-2 rounded-lg border transition-colors cursor-pointer ${
                    isActive
                      ? isCoder
                        ? 'bg-blue-950/40 border-blue-600/70 text-white'
                        : 'bg-purple-950/40 border-purple-600/70 text-white'
                      : 'bg-[#0d1117] hover:bg-[#21262d] border-[#30363d]/50 text-[#c9d1d9]'
                  }`}
                  onClick={() => {
                    onSelectSession(session.id);
                    onClose();
                  }}
                >
                  <div className="flex items-center gap-2 truncate pr-1">
                    <MessageSquare className="w-3.5 h-3.5 text-[#8b949e] flex-shrink-0" />
                    <div className="truncate">
                      <div className="font-medium text-xs truncate">{session.title}</div>
                      <div className="text-[10px] font-mono text-[#8b949e] flex items-center gap-1">
                        <Clock className="w-2.5 h-2.5" />
                        <span>{new Date(session.updatedAt).toLocaleDateString()}</span>
                        <span>•</span>
                        <span>{session.messages.length} msgs</span>
                      </div>
                    </div>
                  </div>

                  {sessions.length > 1 && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onDeleteSession(session.id);
                      }}
                      className="opacity-0 group-hover:opacity-100 p-1 hover:text-rose-400 text-[#8b949e] rounded transition-opacity"
                      title="Delete session"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  )}
                </div>
              );
            })
          )}
        </div>

        {/* Footer */}
        <div className="p-2 border-t border-[#21262d] bg-[#0d1117] text-center">
          <button
            onClick={onCreateSession}
            className="w-full flex items-center justify-center gap-1.5 py-1.5 bg-[#161b22] hover:bg-[#21262d] border border-[#30363d] rounded text-xs font-medium text-white transition-colors"
          >
            <Plus className="w-3.5 h-3.5 text-blue-400" />
            <span>New {panelName} Thread</span>
          </button>
        </div>
      </div>
    </>
  );
};
