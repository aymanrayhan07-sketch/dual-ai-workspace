import React from 'react';
import { 
  FileCode, 
  FolderTree, 
  Terminal, 
  Share2, 
  Cpu, 
  Sparkles, 
  CheckCircle, 
  HelpCircle,
  FileText
} from 'lucide-react';

interface AntigravityMentionsPopoverProps {
  type: 'mention' | 'slash';
  filter: string;
  onSelect: (value: string) => void;
  onClose: () => void;
}

export const AntigravityMentionsPopover: React.FC<AntigravityMentionsPopoverProps> = ({
  type,
  filter,
  onSelect,
  onClose,
}) => {
  const mentionItems = [
    { id: '@workspace', label: '@workspace', desc: 'Reference full project directory structure and files', icon: FolderTree },
    { id: '@files', label: '@files', desc: 'Attach specific files from active project', icon: FileCode },
    { id: '@terminal', label: '@terminal', desc: 'Reference recent terminal outputs & build logs', icon: Terminal },
    { id: '@context', label: '@context', desc: 'Reference Shared Project Context state', icon: Share2 },
    { id: '@diff', label: '@diff', desc: 'Reference uncommitted git diffs', icon: FileText },
  ];

  const slashItems = [
    { id: '/plan', label: '/plan', desc: 'Generate a step-by-step implementation plan', icon: Sparkles },
    { id: '/run', label: '/run', desc: 'Execute build or test command in terminal', icon: Terminal },
    { id: '/fix', label: '/fix', desc: 'Debug and apply code fixes to recent error', icon: CheckCircle },
    { id: '/compact', label: '/compact', desc: 'Summarize conversation history to save tokens', icon: Cpu },
    { id: '/help', label: '/help', desc: 'View Antigravity coding agent documentation', icon: HelpCircle },
  ];

  const items = type === 'mention' ? mentionItems : slashItems;
  const filtered = items.filter((item) =>
    item.label.toLowerCase().includes(filter.toLowerCase()) ||
    item.desc.toLowerCase().includes(filter.toLowerCase())
  );

  return (
    <div className="absolute bottom-full left-3 mb-2 w-80 bg-[#1e1f20] border border-[#3c4043] rounded-xl shadow-2xl overflow-hidden z-50 text-xs animate-in fade-in zoom-in-95 duration-100">
      <div className="p-2 border-b border-[#2e3134] text-[11px] font-mono text-[#9aa0a6] flex items-center justify-between">
        <span>{type === 'mention' ? 'Mention Context' : 'Quick Actions'}</span>
        <span className="text-[10px]">Esc to close</span>
      </div>

      <div className="max-h-56 overflow-y-auto p-1 space-y-0.5">
        {filtered.length === 0 ? (
          <div className="p-3 text-center text-[#9aa0a6] text-xs">No matching commands</div>
        ) : (
          filtered.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                onClick={() => onSelect(item.label)}
                className="w-full flex items-center gap-2.5 p-2 rounded-lg hover:bg-[#282a2c] text-left transition-colors group"
              >
                <div className="w-6 h-6 rounded bg-[#2a2b2e] flex items-center justify-center text-blue-400 group-hover:text-blue-300">
                  <Icon className="w-3.5 h-3.5" />
                </div>
                <div className="flex-1 truncate">
                  <div className="font-mono text-white text-xs">{item.label}</div>
                  <div className="text-[10px] text-[#9aa0a6] truncate">{item.desc}</div>
                </div>
              </button>
            );
          })
        )}
      </div>
    </div>
  );
};
