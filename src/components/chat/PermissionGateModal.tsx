import React from 'react';
import { 
  ShieldAlert, 
  Terminal, 
  Trash2, 
  FileEdit, 
  AlertTriangle, 
  Check, 
  X 
} from 'lucide-react';
import { PendingToolApproval } from '../../services/dualAgentRuntime';

interface PermissionGateModalProps {
  pendingApproval: PendingToolApproval | null;
  onApprove: () => void;
  onReject: () => void;
}

export const PermissionGateModal: React.FC<PermissionGateModalProps> = ({
  pendingApproval,
  onApprove,
  onReject,
}) => {
  if (!pendingApproval) return null;

  const { toolName, parameters, reason } = pendingApproval;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 select-none">
      <div className="bg-[#161b22] border border-amber-600/70 rounded-xl w-full max-w-lg flex flex-col shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="px-5 py-3.5 border-b border-[#21262d] flex items-center justify-between bg-amber-950/40">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-amber-900/60 border border-amber-600 flex items-center justify-center">
              <ShieldAlert className="w-4 h-4 text-amber-400" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-white flex items-center gap-1.5">
                Permission Required for Destructive Action
              </h2>
              <p className="text-[11px] text-amber-300/80 font-mono">
                Security Sandbox Gate
              </p>
            </div>
          </div>
        </div>

        {/* Content Body */}
        <div className="p-5 space-y-4 text-xs font-sans">
          <div className="p-3 bg-[#0d1117] border border-[#30363d] rounded-lg space-y-1.5">
            <div className="flex items-center gap-1.5 text-amber-400 font-semibold font-mono text-[11px]">
              <AlertTriangle className="w-3.5 h-3.5 flex-shrink-0" />
              <span>{reason}</span>
            </div>
            <p className="text-[#8b949e] text-[11px] leading-relaxed">
              The autonomous coding agent requested to perform an operation that can modify your filesystem or execute system-level commands.
            </p>
          </div>

          {/* Details breakdown */}
          <div className="bg-[#0d1117] border border-[#30363d] rounded-lg p-3 space-y-2">
            <div className="flex items-center justify-between text-[11px] font-mono text-[#8b949e]">
              <span>Tool Invoked:</span>
              <span className="text-blue-400 uppercase font-semibold">{toolName}</span>
            </div>

            {parameters.command && (
              <div>
                <span className="text-[10px] font-mono text-[#8b949e] block mb-1">
                  Shell Command:
                </span>
                <pre className="p-2 bg-[#161b22] border border-[#30363d] rounded text-amber-200 font-mono text-xs overflow-x-auto">
                  {parameters.command}
                </pre>
              </div>
            )}

            {parameters.path && (
              <div>
                <span className="text-[10px] font-mono text-[#8b949e] block mb-1">
                  Target Path:
                </span>
                <code className="p-1.5 bg-[#161b22] border border-[#30363d] rounded text-blue-300 font-mono text-xs block truncate">
                  {parameters.path}
                </code>
              </div>
            )}
          </div>
        </div>

        {/* Action Buttons */}
        <div className="px-5 py-3 border-t border-[#21262d] bg-[#0d1117] flex items-center justify-end gap-2.5">
          <button
            onClick={onReject}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-[#21262d] hover:bg-rose-950/60 hover:text-rose-300 hover:border-rose-700 text-[#c9d1d9] rounded text-xs font-medium border border-[#30363d] transition-colors"
          >
            <X className="w-3.5 h-3.5" />
            <span>Deny & Halt</span>
          </button>

          <button
            onClick={onApprove}
            className="flex items-center gap-1.5 px-4 py-1.5 bg-amber-600 hover:bg-amber-500 text-white rounded text-xs font-semibold shadow-sm transition-colors"
          >
            <Check className="w-3.5 h-3.5" />
            <span>Approve & Execute</span>
          </button>
        </div>
      </div>
    </div>
  );
};
