import React, { useState } from 'react';
import { 
  Lightbulb, 
  ArrowRight, 
  X, 
  Check, 
  Send, 
  Bot, 
  Compass, 
  ShieldCheck 
} from 'lucide-react';

interface RecommendationModalProps {
  isOpen: boolean;
  onClose: () => void;
  recommendation: {
    id: string;
    title: string;
    description: string;
  } | null;
  onConfirmSend: (customPrompt: string) => void;
}

export const RecommendationModal: React.FC<RecommendationModalProps> = ({
  isOpen,
  onClose,
  recommendation,
  onConfirmSend,
}) => {
  if (!isOpen || !recommendation) return null;

  const defaultPrompt = `[Actionable Recommendation from Research Assistant]\nRecommendation: ${recommendation.title}\nDetails: ${recommendation.description}\n\nPlease implement this recommendation in the project codebase.`;
  const [editedPrompt, setEditedPrompt] = useState(defaultPrompt);

  const handleSend = () => {
    onConfirmSend(editedPrompt);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-md p-4 select-none animate-in fade-in duration-150">
      <div className="bg-[#12131a] border border-purple-500/40 rounded-2xl w-full max-w-lg flex flex-col shadow-2xl overflow-hidden backdrop-blur-2xl animate-in fade-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="px-5 py-4 border-b border-white/[0.08] flex items-center justify-between bg-purple-950/20">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-xl bg-purple-500/15 border border-purple-500/30 flex items-center justify-center shadow-md shadow-purple-500/10">
              <Lightbulb className="w-4 h-4 text-purple-400" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-white tracking-tight">
                Approve &amp; Transfer Recommendation
              </h2>
              <p className="text-[11px] text-purple-300/80 font-mono">
                Shared Context Action Bridge
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-zinc-500 hover:text-white hover:bg-white/[0.06] transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-5 space-y-4 text-xs font-sans">
          <div className="p-3.5 bg-zinc-900/70 border border-white/[0.08] rounded-xl space-y-1.5 shadow-inner">
            <span className="text-[10px] font-mono uppercase text-purple-400 font-semibold block tracking-wider">
              Suggested by Research Assistant
            </span>
            <div className="text-white font-medium text-xs">{recommendation.title}</div>
            <p className="text-[11px] text-zinc-400 leading-relaxed">{recommendation.description}</p>
          </div>

          {/* Editable Prompt preview */}
          <div>
            <label className="text-[11px] font-mono text-zinc-400 block mb-1.5 flex items-center justify-between">
              <span>Instruction to stage in Coding Agent:</span>
              <span className="text-[10px] text-cyan-400 font-mono">Pending Transfer</span>
            </label>
            <textarea
              rows={5}
              value={editedPrompt}
              onChange={(e) => setEditedPrompt(e.target.value)}
              className="w-full bg-[#090a0f] border border-white/[0.1] focus:border-purple-500/80 rounded-xl p-3 text-xs text-white font-mono resize-none focus:outline-none shadow-inner leading-relaxed"
            />
          </div>

          <div className="flex items-center gap-2 text-[11px] text-emerald-400 font-mono bg-emerald-500/10 border border-emerald-500/20 px-3 py-1.5 rounded-xl">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 flex-shrink-0" />
            <span>Transfers structured instruction directly into Coding Agent input for your review.</span>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="px-5 py-3.5 border-t border-white/[0.08] bg-[#0c0d12] flex items-center justify-end gap-2.5">
          <button
            onClick={onClose}
            className="px-3.5 py-1.5 bg-zinc-800/80 hover:bg-zinc-700 text-zinc-300 rounded-xl text-xs font-medium border border-white/[0.06] transition-colors"
          >
            Cancel
          </button>

          <button
            onClick={handleSend}
            className="flex items-center gap-1.5 px-4 py-1.5 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white rounded-xl text-xs font-semibold shadow-md shadow-purple-500/25 transition-all hover:scale-[1.02] active:scale-[0.98]"
          >
            <span>Approve &amp; Send to Coder</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};
