import React from 'react';
import { 
  Paperclip, 
  Globe, 
  Brain, 
  LayoutTemplate, 
  Layers, 
  Sparkles,
  FileText
} from 'lucide-react';

interface ChatGPTAttachmentsMenuProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectAction: (action: string) => void;
}

export const ChatGPTAttachmentsMenu: React.FC<ChatGPTAttachmentsMenuProps> = ({
  isOpen,
  onClose,
  onSelectAction,
}) => {
  if (!isOpen) return null;

  const actions = [
    { id: 'web_search', label: 'Search Web', desc: 'Browse the live web for research & docs', icon: Globe },
    { id: 'deep_reasoning', label: 'Reason with Deep Thinking', desc: 'Extended step-by-step cognitive analysis', icon: Brain },
    { id: 'shared_context', label: 'Query Antigravity Project Context', desc: 'Inspect what the Coding Agent built', icon: Layers },
    { id: 'upload_file', label: 'Upload Document / Image', desc: 'Analyze PDFs, code, or screenshots', icon: Paperclip },
    { id: 'canvas', label: 'Open in Canvas', desc: 'Collaborate on long-form code or writing', icon: LayoutTemplate },
  ];

  return (
    <>
      <div className="fixed inset-0 z-40" onClick={onClose} />

      <div className="absolute bottom-full left-2 mb-2 w-72 bg-[#2f2f2f] border border-[#424242] rounded-2xl shadow-2xl overflow-hidden z-50 text-xs animate-in fade-in zoom-in-95 duration-100">
        <div className="p-1.5 space-y-0.5">
          {actions.map((act) => {
            const Icon = act.icon;
            return (
              <button
                key={act.id}
                onClick={() => {
                  onSelectAction(act.id);
                  onClose();
                }}
                className="w-full flex items-center gap-3 p-2.5 rounded-xl hover:bg-[#3d3d3d] text-left transition-colors"
              >
                <div className="w-7 h-7 rounded-lg bg-[#212121] flex items-center justify-center text-[#ececec]">
                  <Icon className="w-4 h-4" />
                </div>
                <div className="flex-1 truncate">
                  <div className="font-medium text-[#ececec] text-xs">{act.label}</div>
                  <div className="text-[10px] text-[#b4b4b4] truncate">{act.desc}</div>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </>
  );
};
