import React from 'react';
import { X, Check, Sparkles, Zap, Brain, Shield } from 'lucide-react';

interface ChatGPTUpgradeModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const ChatGPTUpgradeModal: React.FC<ChatGPTUpgradeModalProps> = ({
  isOpen,
  onClose,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm animate-in fade-in duration-150 p-4">
      <div className="relative w-full max-w-2xl bg-[#212121] border border-[#383838] rounded-3xl p-6 text-[#ececec] shadow-2xl space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-[#2f2f2f]">
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-blue-400" />
            <h2 className="text-base font-semibold text-white">Upgrade your plan</h2>
          </div>
          <button
            onClick={onClose}
            className="p-1 hover:bg-[#2f2f2f] rounded-lg text-[#b4b4b4] hover:text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Pricing Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Free / BYOK Tier */}
          <div className="bg-[#181818] border border-[#2f2f2f] rounded-2xl p-5 flex flex-col justify-between space-y-4">
            <div className="space-y-3">
              <div className="text-sm font-semibold text-white">Community BYOK</div>
              <div className="text-2xl font-bold text-white">$0 <span className="text-xs text-[#8e8e8e] font-normal">/ month</span></div>
              <p className="text-xs text-[#b4b4b4]">
                Bring your own API keys. Free unlimited local workspace operations and dual-panel synchronization.
              </p>
              <ul className="space-y-2 text-xs text-[#ececec] pt-2">
                <li className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-emerald-400 flex-shrink-0" />
                  <span>Unlimited BYOK access</span>
                </li>
                <li className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-emerald-400 flex-shrink-0" />
                  <span>Antigravity real tool execution</span>
                </li>
                <li className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-emerald-400 flex-shrink-0" />
                  <span>Shared 4-state project context</span>
                </li>
              </ul>
            </div>
            <button
              onClick={onClose}
              className="w-full py-2 bg-[#2f2f2f] hover:bg-[#383838] rounded-full text-xs font-semibold text-white transition-colors"
            >
              Current Active Plan
            </button>
          </div>

          {/* ChatGPT Plus / Pro Tier */}
          <div className="bg-gradient-to-b from-[#2b2b2b] to-[#1e1e1e] border border-blue-500/50 rounded-2xl p-5 flex flex-col justify-between space-y-4 relative overflow-hidden shadow-lg">
            <div className="absolute top-3 right-3 text-[10px] font-mono px-2 py-0.5 rounded-full bg-blue-600/30 text-blue-300 border border-blue-500/40">
              POPULAR
            </div>
            <div className="space-y-3">
              <div className="text-sm font-semibold text-white flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-blue-400" />
                <span>ChatGPT Plus &amp; Cloud Pro</span>
              </div>
              <div className="text-2xl font-bold text-white">$20 <span className="text-xs text-[#8e8e8e] font-normal">/ month</span></div>
              <p className="text-xs text-[#b4b4b4]">
                Higher messaging limits, priority access to o3-mini &amp; GPT-4o, and multi-device cloud workspace sync.
              </p>
              <ul className="space-y-2 text-xs text-[#ececec] pt-2">
                <li className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-blue-400 flex-shrink-0" />
                  <span>Access to o3-mini, GPT-4o, Claude 3.7</span>
                </li>
                <li className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-blue-400 flex-shrink-0" />
                  <span>Supabase cloud conversation persistence</span>
                </li>
                <li className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-blue-400 flex-shrink-0" />
                  <span>Real-time voice mode with fluid streaming</span>
                </li>
              </ul>
            </div>
            <button
              onClick={() => {
                alert('Plan selection recorded. Cloud tier will be available with GitHub Releases distribution.');
                onClose();
              }}
              className="w-full py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-full text-xs font-semibold transition-colors shadow-md"
            >
              Upgrade with BYOK Continuity
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
