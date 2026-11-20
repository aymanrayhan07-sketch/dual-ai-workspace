import React, { useState } from 'react';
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
  Share2,
  Copy,
  Check,
  ListTodo,
  Sparkles,
  Activity
} from 'lucide-react';
import { useWorkspaceStore } from '../../stores/workspaceStore';
import { SharedContextManager } from '../../services/sharedContextManager';

export const SharedContextInspector: React.FC = () => {
  const { 
    isContextInspectorOpen, 
    setIsContextInspectorOpen, 
    sharedContext, 
    sendRecommendationToCoder,
    setIsDiagnosticsOpen 
  } = useWorkspaceStore();
  const [copied, setCopied] = useState(false);
  const [activeTab, setActiveTab] = useState<'overview' | 'distinction' | 'files' | 'recommendations'>('overview');

  if (!isContextInspectorOpen) return null;

  const handleCopyMarkdown = () => {
    const md = SharedContextManager.exportContextAsMarkdown(sharedContext);
    navigator.clipboard.writeText(md);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-md p-4 select-none animate-in fade-in duration-150">
      <div className="bg-[#12131a] border border-white/[0.1] rounded-2xl w-full max-w-4xl max-h-[85vh] flex flex-col shadow-2xl overflow-hidden backdrop-blur-2xl animate-in fade-in zoom-in-95 duration-150">
        {/* Modal Header */}
        <div className="px-5 py-4 border-b border-white/[0.08] flex items-center justify-between bg-[#0c0d12]">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-xl bg-indigo-500/15 border border-indigo-500/30 flex items-center justify-center shadow-md shadow-indigo-500/10">
              <Share2 className="w-4 h-4 text-indigo-400" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-white flex items-center gap-2 tracking-tight">
                Shared Project Context Manager
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 font-medium">
                  BIDIRECTIONAL NEXUS
                </span>
              </h2>
              <p className="text-[11px] text-zinc-400">
                Connects Coding Agent (Left) and Research Assistant (Right) without full chat bloat
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                setIsContextInspectorOpen(false);
                setIsDiagnosticsOpen(true);
              }}
              className="flex items-center gap-1.5 px-3 py-1 text-xs bg-indigo-500/15 hover:bg-indigo-500/25 text-indigo-300 hover:text-white rounded-xl border border-indigo-500/30 transition-all font-medium"
              title="Open full telemetry and bridge diagnostics"
            >
              <Activity className="w-3.5 h-3.5 text-indigo-400" />
              <span className="text-[11px] font-mono">Bridge Diagnostics ↗</span>
            </button>

            <button
              onClick={handleCopyMarkdown}
              className="flex items-center gap-1.5 px-3 py-1 text-xs bg-zinc-900/80 hover:bg-zinc-800 text-zinc-300 hover:text-white rounded-xl border border-white/[0.08] transition-all"
              title="Copy complete context report as Markdown"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                  <span className="text-emerald-300 text-[11px]">Copied!</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span className="text-[11px]">Copy Markdown</span>
                </>
              )}
            </button>

            <button
              onClick={() => setIsContextInspectorOpen(false)}
              className="p-1 rounded text-[#8b949e] hover:text-white hover:bg-[#21262d] transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="flex items-center gap-1 px-5 py-2 border-b border-[#21262d] bg-[#161b22] text-xs font-mono">
          <button
            onClick={() => setActiveTab('overview')}
            className={`px-3 py-1 rounded transition-colors ${
              activeTab === 'overview' ? 'bg-indigo-600 text-white font-medium' : 'text-[#8b949e] hover:text-white'
            }`}
          >
            Overview & Status
          </button>
          <button
            onClick={() => setActiveTab('distinction')}
            className={`px-3 py-1 rounded transition-colors ${
              activeTab === 'distinction' ? 'bg-indigo-600 text-white font-medium' : 'text-[#8b949e] hover:text-white'
            }`}
          >
            Distinction Matrix (4 States)
          </button>
          <button
            onClick={() => setActiveTab('files')}
            className={`px-3 py-1 rounded transition-colors ${
              activeTab === 'files' ? 'bg-indigo-600 text-white font-medium' : 'text-[#8b949e] hover:text-white'
            }`}
          >
            Files Touched ({sharedContext.filesTouched.length})
          </button>
          <button
            onClick={() => setActiveTab('recommendations')}
            className={`px-3 py-1 rounded transition-colors ${
              activeTab === 'recommendations' ? 'bg-indigo-600 text-white font-medium' : 'text-[#8b949e] hover:text-white'
            }`}
          >
            Recommendations ({sharedContext.recommendationsFromResearch.length})
          </button>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {activeTab === 'overview' && (
            <div className="space-y-4">
              {/* Objective & Tech Stack */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="md:col-span-2 bg-[#0d1117] border border-[#30363d] rounded-lg p-3.5 space-y-1.5">
                  <span className="text-[10px] font-mono uppercase text-[#8b949e] block">
                    Project Objective
                  </span>
                  <p className="text-xs text-[#e6edf3] font-medium leading-relaxed">
                    {sharedContext.projectObjective}
                  </p>
                  <div className="text-[11px] font-mono text-[#8b949e]">
                    Root: <span className="text-blue-400">{sharedContext.rootPath}</span>
                  </div>
                </div>

                <div className="bg-[#0d1117] border border-[#30363d] rounded-lg p-3.5">
                  <span className="text-[10px] font-mono uppercase text-[#8b949e] block mb-1.5">
                    Detected Tech Stack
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

              {/* Status Banner */}
              <div className="bg-[#0d1117] border border-blue-900/40 rounded-lg p-3.5 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded bg-blue-950 border border-blue-700/60 flex items-center justify-center">
                    <Cpu className="w-4 h-4 text-blue-400" />
                  </div>
                  <div>
                    <span className="text-[10px] font-mono uppercase text-[#8b949e] block">
                      Coding Agent State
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

              {/* Errors & Resolutions Section */}
              {sharedContext.errorsEncountered.length > 0 && (
                <div className="bg-[#0d1117] border border-[#30363d] rounded-lg p-3.5 space-y-2">
                  <span className="text-[11px] font-mono uppercase text-[#8b949e] flex items-center gap-1.5">
                    <AlertOctagon className="w-3.5 h-3.5 text-amber-400" />
                    Errors Encountered &amp; Resolutions ({sharedContext.errorsEncountered.length})
                  </span>
                  <div className="space-y-1.5">
                    {sharedContext.errorsEncountered.map((err) => (
                      <div
                        key={err.id}
                        className={`p-2.5 rounded border text-xs font-mono ${
                          err.resolved
                            ? 'bg-emerald-950/20 border-emerald-900/50 text-[#c9d1d9]'
                            : 'bg-rose-950/20 border-rose-900/50 text-rose-300'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-semibold text-white">[{err.context}] {err.message}</span>
                          <span className={`text-[9px] uppercase px-1.5 py-0.5 rounded border ${
                            err.resolved
                              ? 'bg-emerald-950 text-emerald-400 border-emerald-800'
                              : 'bg-rose-950 text-rose-400 border-rose-800'
                          }`}>
                            {err.resolved ? 'RESOLVED' : 'ACTIVE'}
                          </span>
                        </div>
                        {err.resolution && (
                          <div className="text-[10px] text-emerald-400 mt-1">
                            ✓ Resolution: {err.resolution}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Decisions */}
              <div className="bg-[#0d1117] border border-[#30363d] rounded-lg p-3.5 space-y-2">
                <span className="text-[11px] font-mono uppercase text-[#8b949e] flex items-center gap-1.5">
                  <GitCommit className="w-3.5 h-3.5 text-blue-400" /> Architectural & Technical Decisions
                </span>
                <div className="space-y-1.5">
                  {sharedContext.keyDecisions.map((dec, idx) => (
                    <div key={idx} className="p-2 bg-[#161b22] border border-[#30363d] rounded text-xs">
                      <div className="text-white font-medium">{dec.decision}</div>
                      <div className="text-[10px] text-[#8b949e] mt-0.5">{dec.rationale}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'distinction' && (
            <div className="space-y-4">
              <div className="p-3 bg-indigo-950/40 border border-indigo-800/60 rounded-lg text-xs text-indigo-200">
                The Research Assistant uses this 4-state distinction matrix to know what was originally asked, what was actually built, what remains pending, and what recommendations were proposed.
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* 1. User Original Requests */}
                <div className="bg-[#0d1117] border border-[#30363d] rounded-lg p-3.5 space-y-2">
                  <span className="text-xs font-semibold text-blue-300 flex items-center gap-1.5">
                    <ListTodo className="w-3.5 h-3.5 text-blue-400" /> 1. User Original Requests
                  </span>
                  <div className="space-y-1.5">
                    {sharedContext.userOriginalRequests.map((req) => (
                      <div key={req.id} className="p-2 bg-[#161b22] border border-[#30363d] rounded text-[11px] flex items-center justify-between">
                        <span className="text-[#c9d1d9] truncate pr-2">{req.request}</span>
                        <span className="text-[9px] uppercase font-mono px-1.5 py-0.5 rounded bg-blue-950 text-blue-400 border border-blue-800">
                          {req.status}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* 2. Coding Agent Actual Implementation */}
                <div className="bg-[#0d1117] border border-[#30363d] rounded-lg p-3.5 space-y-2">
                  <span className="text-xs font-semibold text-emerald-300 flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> 2. Actual Agent Implementations
                  </span>
                  <div className="space-y-1.5">
                    {sharedContext.featuresImplemented.map((feat, idx) => (
                      <div key={idx} className="p-2 bg-[#161b22] border border-emerald-900/40 rounded text-[11px] text-[#c9d1d9] flex items-center gap-1.5">
                        <CheckCircle2 className="w-3 h-3 text-emerald-400 flex-shrink-0" />
                        <span>{feat}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* 3. Incomplete / Pending Work */}
                <div className="bg-[#0d1117] border border-[#30363d] rounded-lg p-3.5 space-y-2">
                  <span className="text-xs font-semibold text-amber-300 flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-amber-400" /> 3. Incomplete / Pending Work
                  </span>
                  <div className="space-y-1.5">
                    {sharedContext.featuresPending.map((feat, idx) => (
                      <div key={idx} className="p-2 bg-[#161b22] border border-amber-900/40 rounded text-[11px] text-[#8b949e] flex items-center gap-1.5">
                        <Clock className="w-3 h-3 text-amber-400 flex-shrink-0" />
                        <span>{feat}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* 4. Research Recommendations */}
                <div className="bg-[#0d1117] border border-[#30363d] rounded-lg p-3.5 space-y-2">
                  <span className="text-xs font-semibold text-purple-300 flex items-center gap-1.5">
                    <Lightbulb className="w-3.5 h-3.5 text-purple-400" /> 4. Research Recommendations
                  </span>
                  <div className="space-y-1.5">
                    {sharedContext.recommendationsFromResearch.map((rec) => (
                      <div key={rec.id} className="p-2 bg-[#161b22] border border-purple-900/40 rounded text-[11px] flex items-center justify-between">
                        <span className="text-[#c9d1d9] truncate pr-2">{rec.recommendation}</span>
                        <span className="text-[9px] uppercase font-mono px-1.5 py-0.5 rounded bg-purple-950 text-purple-300 border border-purple-800">
                          {rec.status}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'files' && (
            <div className="space-y-2">
              {sharedContext.filesTouched.map((file, idx) => (
                <div
                  key={idx}
                  className="p-2.5 bg-[#0d1117] border border-[#30363d] rounded-lg text-xs flex items-center justify-between"
                >
                  <div className="truncate pr-2">
                    <div className="text-blue-300 font-mono font-medium">{file.path}</div>
                    {file.summary && (
                      <p className="text-[11px] text-[#8b949e] truncate">{file.summary}</p>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-mono text-[#8b949e]">
                      {new Date(file.timestamp).toLocaleTimeString()}
                    </span>
                    <span
                      className={`text-[9px] font-mono uppercase px-2 py-0.5 rounded ${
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
                </div>
              ))}
            </div>
          )}

          {activeTab === 'recommendations' && (
            <div className="space-y-3">
              {sharedContext.recommendationsFromResearch.map((rec) => (
                <div key={rec.id} className="p-3 bg-[#0d1117] border border-purple-900/50 rounded-lg space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-white">{rec.recommendation}</span>
                    <span className="text-[10px] uppercase font-mono px-2 py-0.5 rounded bg-purple-950 text-purple-300 border border-purple-800">
                      {rec.status}
                    </span>
                  </div>
                  <p className="text-[11px] text-[#8b949e]">{rec.rationale}</p>
                  <div className="flex justify-end pt-1">
                    {rec.status === 'sent_to_coder' ? (
                      <span className="text-[10px] font-mono text-emerald-400 bg-emerald-950/70 border border-emerald-800 px-2.5 py-0.5 rounded">
                        ✓ Transferred to Coding Agent Queue
                      </span>
                    ) : (
                      <button
                        onClick={() => sendRecommendationToCoder(rec.id)}
                        className="text-[11px] font-mono text-white bg-purple-600 hover:bg-purple-500 px-3 py-1 rounded transition-colors"
                      >
                        Approve & Send to Coder
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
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
