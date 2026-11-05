import React, { useState } from 'react';
import { 
  Menu, 
  ChevronDown, 
  Sparkles, 
  SquarePen, 
  MoreHorizontal, 
  Minus, 
  Square, 
  X,
  Check,
  Zap,
  Brain,
  SlidersHorizontal,
  FileText,
  Trash2
} from 'lucide-react';
import { useWorkspaceStore } from '../../stores/workspaceStore';

interface ChatGPTHeaderProps {
  onToggleSidebar: () => void;
  onNewChat: () => void;
  onOpenUpgrade: () => void;
  onOpenContextInspector: () => void;
  onOpenSettings: () => void;
}

export const ChatGPTHeader: React.FC<ChatGPTHeaderProps> = ({
  onToggleSidebar,
  onNewChat,
  onOpenUpgrade,
  onOpenContextInspector,
  onOpenSettings,
}) => {
  const { researchModel, setResearchModel, models, clearResearchMessages } = useWorkspaceStore();
  const [isModelMenuOpen, setIsModelMenuOpen] = useState(false);
  const [isMoreMenuOpen, setIsMoreMenuOpen] = useState(false);

  const activeModel = models.find((m) => m.id === researchModel) || {
    id: researchModel,
    name: 'ChatGPT 4o',
  };

  const chatGPTModelOptions = [
    { id: 'gpt-4o', name: 'GPT-4o', desc: 'Our smartest and most versatile model for everyday tasks', icon: Zap },
    { id: 'o3-mini', name: 'o3-mini', desc: 'Fast, flexible reasoning model for coding & STEM', icon: Brain },
    { id: 'gpt-4o-mini', name: 'GPT-4o mini', desc: 'Fast and lightweight model for quick assistance', icon: Sparkles },
    { id: 'claude-3-7-sonnet-20250219', name: 'Claude 3.7 Sonnet', desc: 'Hybrid reasoning and deep coding analysis', icon: Sparkles },
    { id: 'deepseek/deepseek-r1', name: 'DeepSeek R1', desc: 'Open-weights deep reasoning engine', icon: Brain },
  ];

  return (
    <div className="bg-[#212121] text-[#ececec] select-none flex-shrink-0 border-b border-[#2f2f2f] relative">
      {/* 1. Native Windows Titlebar */}
      <div className="h-7 px-3 flex items-center justify-between text-[11px] font-sans border-b border-[#282828]">
        <div className="flex items-center gap-2 text-[#b4b4b4]">
          <span className="text-white font-medium flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 inline-block" />
            ChatGPT Classic
          </span>
        </div>

        {/* Windows Window Controls */}
        <div className="flex items-center">
          <button 
            onClick={() => {}}
            className="w-8 h-7 flex items-center justify-center hover:bg-[#343541] text-[#b4b4b4] hover:text-white transition-colors"
          >
            <Minus className="w-3 h-3" />
          </button>
          <button 
            onClick={() => {}}
            className="w-8 h-7 flex items-center justify-center hover:bg-[#343541] text-[#b4b4b4] hover:text-white transition-colors"
          >
            <Square className="w-2.5 h-2.5" />
          </button>
          <button 
            onClick={() => {}}
            className="w-8 h-7 flex items-center justify-center hover:bg-rose-600 text-[#b4b4b4] hover:text-white transition-colors"
          >
            <X className="w-3 h-3" />
          </button>
        </div>
      </div>

      {/* 2. Main Navigation Toolbar matching exact screenshot */}
      <div className="h-10 px-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          {/* Hamburger Menu (Toggles ChatGPT Conversation History) */}
          <button
            onClick={onToggleSidebar}
            className="p-1.5 hover:bg-[#2f2f2f] rounded-lg text-[#ececec] transition-colors"
            title="Toggle Sidebar"
          >
            <Menu className="w-4 h-4" />
          </button>

          {/* Model Selector Dropdown: "= ChatGPT v" */}
          <div className="relative">
            <button
              onClick={() => setIsModelMenuOpen(!isModelMenuOpen)}
              className="flex items-center gap-1.5 px-2.5 py-1 hover:bg-[#2f2f2f] rounded-lg text-sm font-semibold text-[#ececec] transition-colors"
            >
              <span>{activeModel.name.includes('GPT') ? activeModel.name : `ChatGPT (${activeModel.name.split(' ')[0]})`}</span>
              <ChevronDown className="w-3.5 h-3.5 text-[#b4b4b4]" />
            </button>

            {/* Model Selection Menu */}
            {isModelMenuOpen && (
              <>
                <div className="fixed inset-0 z-40" onClick={() => setIsModelMenuOpen(false)} />
                <div className="absolute top-full left-0 mt-1 w-72 bg-[#2f2f2f] border border-[#424242] rounded-2xl shadow-2xl overflow-hidden z-50 p-1.5 space-y-1 animate-in fade-in zoom-in-95 duration-100">
                  <div className="px-3 py-1.5 text-[10px] uppercase font-mono text-[#b4b4b4]">
                    Select Model
                  </div>
                  {chatGPTModelOptions.map((opt) => {
                    const isSelected = opt.id === researchModel;
                    const Icon = opt.icon;
                    return (
                      <button
                        key={opt.id}
                        onClick={() => {
                          setResearchModel(opt.id);
                          setIsModelMenuOpen(false);
                        }}
                        className={`w-full flex items-center justify-between p-2 rounded-xl text-left transition-colors ${
                          isSelected ? 'bg-[#424242] text-white' : 'hover:bg-[#383838] text-[#ececec]'
                        }`}
                      >
                        <div className="flex items-start gap-2.5">
                          <Icon className="w-4 h-4 text-purple-400 mt-0.5 flex-shrink-0" />
                          <div>
                            <div className="text-xs font-medium">{opt.name}</div>
                            <div className="text-[10px] text-[#b4b4b4] leading-tight">{opt.desc}</div>
                          </div>
                        </div>
                        {isSelected && <Check className="w-3.5 h-3.5 text-white flex-shrink-0 ml-2" />}
                      </button>
                    );
                  })}
                </div>
              </>
            )}
          </div>
        </div>

        {/* Right Toolbar Actions: + Upgrade, Compose, More */}
        <div className="flex items-center gap-2">
          {/* + Upgrade Pill Button */}
          <button
            onClick={onOpenUpgrade}
            className="flex items-center gap-1.5 px-3 py-1 bg-[#2f2f2f] hover:bg-[#383838] border border-[#424242] rounded-full text-xs font-medium text-white transition-colors shadow-sm"
          >
            <Sparkles className="w-3 h-3 text-blue-400" />
            <span>Upgrade</span>
          </button>

          {/* New Chat Button */}
          <button
            onClick={onNewChat}
            className="p-1.5 hover:bg-[#2f2f2f] rounded-lg text-[#ececec] transition-colors"
            title="New Chat"
          >
            <SquarePen className="w-4 h-4" />
          </button>

          {/* More Options Menu */}
          <div className="relative">
            <button 
              onClick={() => setIsMoreMenuOpen(!isMoreMenuOpen)}
              className="p-1.5 hover:bg-[#2f2f2f] rounded-lg text-[#ececec] transition-colors"
            >
              <MoreHorizontal className="w-4 h-4" />
            </button>

            {isMoreMenuOpen && (
              <>
                <div className="fixed inset-0 z-40" onClick={() => setIsMoreMenuOpen(false)} />
                <div className="absolute top-full right-0 mt-1 w-56 bg-[#2f2f2f] border border-[#424242] rounded-xl shadow-2xl py-1 text-xs text-[#ececec] z-50">
                  <button
                    onClick={() => { onOpenContextInspector(); setIsMoreMenuOpen(false); }}
                    className="w-full text-left px-3 py-2 hover:bg-[#383838] flex items-center gap-2"
                  >
                    <FileText className="w-3.5 h-3.5 text-purple-400" />
                    <span>Inspect Shared Project Context</span>
                  </button>
                  <button
                    onClick={() => { onOpenSettings(); setIsMoreMenuOpen(false); }}
                    className="w-full text-left px-3 py-2 hover:bg-[#383838] flex items-center gap-2"
                  >
                    <SlidersHorizontal className="w-3.5 h-3.5 text-blue-400" />
                    <span>BYOK API Keys &amp; Settings</span>
                  </button>
                  <div className="border-t border-[#3c3c3c] my-1" />
                  <button
                    onClick={() => { clearResearchMessages(); setIsMoreMenuOpen(false); }}
                    className="w-full text-left px-3 py-2 hover:bg-[#383838] text-rose-400 flex items-center gap-2"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Clear Conversation</span>
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
