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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 select-none">
      <div className="bg-[#161b22] border border-purple-500/70 rounded-xl w-full max-w-lg flex flex-col shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="px-5 py-3.5 border-b border-[#21262d] flex items-center justify-between bg-purple-950/40">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-purple-900/60 border border-purple-600 flex items-center justify-center">
              <Lightbulb className="w-4 h-4 text-purple-400" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-white">
                Approve & Transfer Recommendation
              </h2>
              <p className="text-[11px] text-purple-300/80 font-mono">
                Shared Context Action Bridge
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1 rounded text-[#8b949e] hover:text-white transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-5 space-y-4 text-xs font-sans">
          <div className="p-3 bg-[#0d1117] border border-[#30363d] rounded-lg space-y-1">
            <span className="text-[10px] font-mono uppercase text-purple-400 font-semibold block">
              Suggested by Research Assistant
            </span>
            <div className="text-white font-medium text-xs">{recommendation.title}</div>
            <p className="text-[11px] text-[#8b949e]">{recommendation.description}</p>
          </div>

          {/* Editable Prompt preview */}
          <div>
            <label className="text-[11px] font-mono text-[#8b949e] block mb-1.5 flex items-center justify-between">
              <span>Instruction to send to Coding Agent (editable):</span>
              <span className="text-[10px] text-blue-400">Coding Agent Queue</span>
            </label>
            <textarea
              rows={5}
              value={editedPrompt}
              onChange={(e) => setEditedPrompt(e.target.value)}
              className="w-full bg-[#0d1117] border border-[#30363d] focus:border-purple-500 rounded p-2.5 text-xs text-white font-mono resize-none focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-2 text-[11px] text-emerald-400 font-mono">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Requires explicit user approval before execution in left panel.</span>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="px-5 py-3 border-t border-[#21262d] bg-[#0d1117] flex items-center justify-end gap-2.5">
          <button
            onClick={onClose}
            className="px-3 py-1.5 bg-[#21262d] hover:bg-[#30363d] text-[#c9d1d9] rounded text-xs font-medium border border-[#30363d] transition-colors"
          >
            Cancel
          </button>

          <button
            onClick={handleSend}
            className="flex items-center gap-1.5 px-4 py-1.5 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white rounded text-xs font-semibold shadow-sm transition-all"
          >
            <span>Approve & Send to Coder</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};
