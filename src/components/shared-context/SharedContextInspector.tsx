import React from 'react';
import { 
  X, 
  Layers, 
  FileCode2, 
  CheckCircle2, 
  Clock, 
  AlertOctagon, 
  Lightbulb, 
  GitCommit, 
  Cpu, 
  Share2 
} from 'lucide-react';
import { useWorkspaceStore } from '../../stores/workspaceStore';

export const SharedContextInspector: React.FC = () => {
  const { isContextInspectorOpen, setIsContextInspectorOpen, sharedContext, sendRecommendationToCoder } = useWorkspaceStore();

  if (!isContextInspectorOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
      <div className="bg-[#161b22] border border-[#30363d] rounded-xl w-full max-w-4xl max-h-[85vh] flex flex-col shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        {/* Modal Header */}
        <div className="px-5 py-3.5 border-b border-[#21262d] flex items-center justify-between bg-[#0d1117]">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-indigo-950 border border-indigo-700/60 flex items-center justify-center">
              <Share2 className="w-4 h-4 text-indigo-400" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-white flex items-center gap-2">
                Shared Project Context Inspector
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-950 text-emerald-400 border border-emerald-800">
                  REAL-TIME SYNCHRONIZED
                </span>
              </h2>
              <p className="text-[11px] text-[#8b949e]">
                Normalized state shared between Coding Agent and Research Assistant
              </p>
            </div>
          </div>

          <button
            onClick={() => setIsContextInspectorOpen(false)}
            className="p-1 rounded text-[#8b949e] hover:text-white hover:bg-[#21262d] transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {/* Top Row: Objective & Tech Stack */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="md:col-span-2 bg-[#0d1117] border border-[#30363d] rounded-lg p-3.5">
              <span className="text-[11px] font-mono uppercase text-[#8b949e] block mb-1">
                Project Objective
              </span>
              <p className="text-xs text-[#e6edf3] font-medium leading-relaxed">
                {sharedContext.projectObjective}
              </p>
              <div className="mt-2 text-[11px] font-mono text-[#8b949e]">
                Root: <span className="text-blue-400">{sharedContext.rootPath}</span>
              </div>
            </div>

            <div className="bg-[#0d1117] border border-[#30363d] rounded-lg p-3.5">
              <span className="text-[11px] font-mono uppercase text-[#8b949e] block mb-1.5">
                Tech Stack
              </span>
              <div className="flex flex-wrap gap-1.5">
                {sharedContext.techStack.map((tech) => (
                  <span
                    key={tech}
                    className="text-[10px] font-mono bg-[#161b22] text-[#c9d1d9] border border-[#30363d] px-2 py-0.5 rounded"
                  >
                    {tech}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Execution Status Card */}
          <div className="bg-[#0d1117] border border-blue-900/40 rounded-lg p-3.5 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded bg-blue-950 border border-blue-700/60 flex items-center justify-center">
                <Cpu className="w-4 h-4 text-blue-400" />
              </div>
              <div>
                <span className="text-[10px] font-mono uppercase text-[#8b949e] block">
                  Current Coding Agent Execution Status
                </span>
                <span className="text-xs font-semibold text-blue-300 font-mono capitalize">
                  {sharedContext.currentExecutionStatus.replace('_', ' ')}
                </span>
                <p className="text-[11px] text-[#8b949e]">{sharedContext.lastActionSummary}</p>
              </div>
            </div>
            <div className="text-[10px] font-mono text-[#6e7681]">
              Updated: {new Date(sharedContext.updatedAt).toLocaleTimeString()}
            </div>
          </div>

          {/* Grid: Files Touched & Requirements */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Files Touched */}
            <div className="bg-[#0d1117] border border-[#30363d] rounded-lg p-3.5 flex flex-col">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-mono uppercase text-[#8b949e] flex items-center gap-1.5">
                  <FileCode2 className="w-3.5 h-3.5 text-blue-400" /> Files Created or Modified
                </span>
                <span className="text-[10px] font-mono text-[#8b949e]">
                  {sharedContext.filesTouched.length} total
                </span>
              </div>
              <div className="space-y-2 overflow-y-auto max-h-48 pr-1">
                {sharedContext.filesTouched.map((file, idx) => (
                  <div
                    key={idx}
                    className="p-2 bg-[#161b22] border border-[#30363d] rounded text-[11px] flex items-center justify-between"
                  >
                    <div className="truncate pr-2">
                      <span className="text-blue-300 font-mono font-medium">{file.path}</span>
                      {file.summary && (
                        <p className="text-[10px] text-[#8b949e] truncate">{file.summary}</p>
                      )}
                    </div>
                    <span
                      className={`text-[9px] font-mono uppercase px-1.5 py-0.5 rounded ${
                        file.changeType === 'created'
                          ? 'bg-emerald-950 text-emerald-400 border border-emerald-800'
                          : file.changeType === 'modified'
                          ? 'bg-blue-950 text-blue-400 border border-blue-800'
                          : 'bg-rose-950 text-rose-400 border border-rose-800'
                      }`}
                    >
                      {file.changeType}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Features Status */}
            <div className="bg-[#0d1117] border border-[#30363d] rounded-lg p-3.5 flex flex-col">
              <span className="text-[11px] font-mono uppercase text-[#8b949e] flex items-center gap-1.5 mb-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> Features & Tasks Status
              </span>
              <div className="space-y-1.5 overflow-y-auto max-h-48 pr-1">
                {sharedContext.featuresImplemented.map((feat, idx) => (
                  <div key={`imp-${idx}`} className="flex items-center gap-2 text-xs text-[#c9d1d9]">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 flex-shrink-0" />
                    <span className="truncate">{feat}</span>
                  </div>
                ))}
                {sharedContext.featuresPending.map((feat, idx) => (
                  <div key={`pen-${idx}`} className="flex items-center gap-2 text-xs text-[#8b949e]">
                    <Clock className="w-3.5 h-3.5 text-amber-400 flex-shrink-0" />
                    <span className="truncate">{feat}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Research Recommendations & Key Decisions */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-[#0d1117] border border-[#30363d] rounded-lg p-3.5">
              <span className="text-[11px] font-mono uppercase text-[#8b949e] flex items-center gap-1.5 mb-2">
                <Lightbulb className="w-3.5 h-3.5 text-purple-400" /> Research Recommendations
              </span>
              <div className="space-y-2">
                {sharedContext.recommendationsFromResearch.map((rec) => (
                  <div key={rec.id} className="p-2 bg-[#161b22] border border-purple-900/40 rounded text-xs space-y-1">
                    <p className="text-[#e6edf3] font-medium">{rec.recommendation}</p>
                    <p className="text-[10px] text-[#8b949e]">{rec.rationale}</p>
                    <div className="flex justify-end pt-1">
                      {rec.status === 'sent_to_coder' ? (
                        <span className="text-[10px] font-mono text-emerald-400 bg-emerald-950/70 border border-emerald-800 px-2 py-0.5 rounded">
                          ✓ Sent to Coding Agent
                        </span>
                      ) : (
                        <button
                          onClick={() => sendRecommendationToCoder(rec.id)}
                          className="text-[10px] font-mono text-white bg-purple-600 hover:bg-purple-500 px-2 py-0.5 rounded transition-colors"
                        >
                          Approve & Send
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-[#0d1117] border border-[#30363d] rounded-lg p-3.5">
              <span className="text-[11px] font-mono uppercase text-[#8b949e] flex items-center gap-1.5 mb-2">
                <GitCommit className="w-3.5 h-3.5 text-blue-400" /> Important Technical Decisions
              </span>
              <div className="space-y-2">
                {sharedContext.keyDecisions.map((dec, idx) => (
                  <div key={idx} className="p-2 bg-[#161b22] border border-[#30363d] rounded text-xs">
                    <div className="text-white font-medium">{dec.decision}</div>
                    <div className="text-[10px] text-[#8b949e] mt-0.5">{dec.rationale}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="px-5 py-2.5 border-t border-[#21262d] bg-[#0d1117] flex justify-end">
          <button
            onClick={() => setIsContextInspectorOpen(false)}
            className="px-4 py-1 text-xs bg-[#21262d] hover:bg-[#30363d] text-white rounded font-medium transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
