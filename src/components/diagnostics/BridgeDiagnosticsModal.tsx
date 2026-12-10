import { 
  X, 
  Activity, 
  CheckCircle2, 
  Clock, 
  AlertCircle, 
  ArrowRight, 
  Share2, 
  Copy, 
  Check, 
  RotateCcw, 
  Play, 
  FileCode, 
  Cpu, 
  Terminal, 
  Eye, 
  Layers,
  Sparkles,
  ToggleLeft,
  ToggleRight
} from 'lucide-react';
import React, { useState } from 'react';
import { SharedContextEngine } from '../../services/sharedContextEngine';
import { useWorkspaceStore } from '../../stores/workspaceStore';

export const BridgeDiagnosticsModal: React.FC = () => {
  const {
    isDiagnosticsOpen,
    setIsDiagnosticsOpen,
    workspaceMode,
    setWorkspaceMode,
    isMockMode,
    setIsMockMode,
    diagnostics,
    sharedContext,
    resetSharedSession,
  } = useWorkspaceStore();

  const [copiedPayload, setCopiedPayload] = useState(false);
  const [showRawPayload, setShowRawPayload] = useState(false);
  const [activeTab, setActiveTab] = useState<'pipeline' | 'events' | 'payload'>('pipeline');

  if (!isDiagnosticsOpen) return null;

  const currentPayload = diagnostics.lastPayloadTransferred || 
    SharedContextEngine.constructContextPayload(sharedContext, isMockMode);

  const handleCopyPayload = () => {
    navigator.clipboard.writeText(currentPayload);
    setCopiedPayload(true);
    setTimeout(() => setCopiedPayload(false), 1500);
  };

  const formatTimestamp = (ts: number | null) => {
    if (!ts) return 'Never';
    return new Date(ts).toLocaleTimeString();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-md p-4 select-none font-sans animate-in fade-in duration-150">
      <div className="bg-[#12131a] border border-white/[0.1] rounded-2xl w-full max-w-4xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden backdrop-blur-2xl animate-in fade-in zoom-in-95 duration-150">
        
        {/* Header */}
        <div className="px-5 py-4 border-b border-white/[0.08] flex items-center justify-between bg-[#0c0d12]">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-xl bg-cyan-500/15 border border-cyan-500/30 flex items-center justify-center shadow-md shadow-cyan-500/10">
              <Activity className="w-4 h-4 text-cyan-400" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-semibold text-white tracking-tight">
                  Shared Context Bridge Diagnostics
                </h2>
                <span className={`text-[10px] font-mono px-2 py-0.5 rounded-full border font-medium ${
                  workspaceMode === 'llm_test'
                    ? 'bg-blue-500/15 text-blue-300 border-blue-500/30'
                    : 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                }`}>
                  {workspaceMode === 'llm_test' ? 'CHAT ONLY' : 'FULL AGENT'}
                </span>
              </div>
              <p className="text-[11px] text-zinc-400">
                Real-time telemetry and payload verification across the Dual AI bridge
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {/* 2-Mode Selector */}
            <div className="flex items-center bg-zinc-900 border border-white/[0.08] rounded-full p-0.5 text-[11px] font-sans">
              <button
                onClick={() => setWorkspaceMode('llm_test')}
                className={`px-2.5 py-0.5 rounded-full transition-all ${
                  workspaceMode === 'llm_test' ? 'bg-blue-500/20 text-blue-300 border border-blue-500/40 font-medium' : 'text-zinc-400 hover:text-white'
                }`}
              >
                Chat Only
              </button>
              <button
                onClick={() => setWorkspaceMode('full_integration')}
                className={`px-2.5 py-0.5 rounded-full transition-all ${
                  workspaceMode === 'full_integration' ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 font-medium' : 'text-zinc-400 hover:text-white'
                }`}
              >
                Full Agent
              </button>
            </div>

            <button
              onClick={() => setIsDiagnosticsOpen(false)}
              className="p-1.5 rounded-lg text-zinc-500 hover:text-white hover:bg-white/[0.06] transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Tab Bar */}
        <div className="flex items-center justify-between px-5 py-2 border-b border-[#21262d] bg-[#161b22] text-xs font-mono">
          <div className="flex items-center gap-1">
            <button
              onClick={() => setActiveTab('pipeline')}
              className={`px-3 py-1 rounded transition-colors ${
                activeTab === 'pipeline' ? 'bg-blue-600 text-white font-medium' : 'text-[#8b949e] hover:text-white'
              }`}
            >
              Bridge Pipeline Status
            </button>
            <button
              onClick={() => setActiveTab('events')}
              className={`px-3 py-1 rounded transition-colors ${
                activeTab === 'events' ? 'bg-blue-600 text-white font-medium' : 'text-[#8b949e] hover:text-white'
              }`}
            >
              Captured Events ({diagnostics.eventsCapturedCount})
            </button>
            <button
              onClick={() => setActiveTab('payload')}
              className={`px-3 py-1 rounded transition-colors ${
                activeTab === 'payload' ? 'bg-blue-600 text-white font-medium' : 'text-[#8b949e] hover:text-white'
              }`}
            >
              Payload Inspector
            </button>
          </div>

          <button
            onClick={resetSharedSession}
            className="flex items-center gap-1 text-[11px] text-rose-400 hover:text-rose-300 transition-colors"
            title="Reset simulated session"
          >
            <RotateCcw className="w-3 h-3" />
            <span>Reset Session</span>
          </button>
        </div>

        {/* Body Content */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          
          {/* TAB 1: PIPELINE STATUS */}
          {activeTab === 'pipeline' && (
            <div className="space-y-4">
              
              {/* 4-Stage Diagnostics Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                
                {/* Stage 1: Coding Agent Event Capture */}
                <div className="bg-[#0d1117] border border-[#30363d] rounded-xl p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-white flex items-center gap-2">
                      <Terminal className="w-4 h-4 text-blue-400" />
                      1. Event Capture Stage
                    </span>
                    <span className={`text-[10px] font-mono px-2 py-0.5 rounded border uppercase font-medium ${
                      diagnostics.eventCaptureStatus === 'active'
                        ? 'bg-blue-950 text-blue-300 border-blue-800'
                        : 'bg-[#21262d] text-[#8b949e] border-[#30363d]'
                    }`}>
                      {diagnostics.eventCaptureStatus}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-xs font-mono">
                    <div className="p-2 bg-[#161b22] rounded border border-[#21262d]">
                      <span className="text-[10px] text-[#8b949e] block">Events Captured</span>
                      <span className="text-base font-bold text-white">{diagnostics.eventsCapturedCount}</span>
                    </div>
                    <div className="p-2 bg-[#161b22] rounded border border-[#21262d]">
                      <span className="text-[10px] text-[#8b949e] block">Last Event Time</span>
                      <span className="text-xs font-medium text-[#c9d1d9]">{formatTimestamp(diagnostics.lastEventTimestamp)}</span>
                    </div>
                  </div>

                  <div className="text-[11px] text-[#8b949e]">
                    Captures tool calls, file writes, diff edits, errors, and task status from Coding Agent.
                  </div>
                </div>

                {/* Stage 2: Context Generation Engine */}
                <div className="bg-[#0d1117] border border-[#30363d] rounded-xl p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-white flex items-center gap-2">
                      <Layers className="w-4 h-4 text-indigo-400" />
                      2. Context Generation Stage
                    </span>
                    <span className={`text-[10px] font-mono px-2 py-0.5 rounded border uppercase font-medium ${
                      diagnostics.contextGenerationStatus === 'generated'
                        ? 'bg-emerald-950 text-emerald-300 border-emerald-800'
                        : 'bg-amber-950 text-amber-300 border-amber-800'
                    }`}>
                      {diagnostics.contextGenerationStatus}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-xs font-mono">
                    <div className="p-2 bg-[#161b22] rounded border border-[#21262d]">
                      <span className="text-[10px] text-[#8b949e] block">Files in Context</span>
                      <span className="text-base font-bold text-white">{diagnostics.filesIncludedCount}</span>
                    </div>
                    <div className="p-2 bg-[#161b22] rounded border border-[#21262d]">
                      <span className="text-[10px] text-[#8b949e] block">Last Generated</span>
                      <span className="text-xs font-medium text-[#c9d1d9]">{formatTimestamp(diagnostics.lastContextUpdateTimestamp)}</span>
                    </div>
                  </div>

                  <div className="text-[11px] text-[#8b949e]">
                    Generates structured 4-state memory (requests, implementations, pending, recommendations).
                  </div>
                </div>

                {/* Stage 3: Context Transfer Bridge */}
                <div className="bg-[#0d1117] border border-[#30363d] rounded-xl p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-white flex items-center gap-2">
                      <Share2 className="w-4 h-4 text-cyan-400" />
                      3. Context Transfer Stage
                    </span>
                    <span className={`text-[10px] font-mono px-2 py-0.5 rounded border uppercase font-medium ${
                      diagnostics.contextTransferStatus === 'success'
                        ? 'bg-emerald-950 text-emerald-300 border-emerald-800'
                        : diagnostics.contextTransferStatus === 'transferring'
                        ? 'bg-cyan-950 text-cyan-300 border-cyan-800 animate-pulse'
                        : diagnostics.contextTransferStatus === 'failed'
                        ? 'bg-rose-950 text-rose-300 border-rose-800'
                        : 'bg-[#21262d] text-[#8b949e] border-[#30363d]'
                    }`}>
                      {diagnostics.contextTransferStatus}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-xs font-mono">
                    <div className="p-2 bg-[#161b22] rounded border border-[#21262d]">
                      <span className="text-[10px] text-[#8b949e] block">Payload Est. Tokens</span>
                      <span className="text-base font-bold text-white">
                        {diagnostics.lastPayloadMetadata?.tokenCountEstimate || SharedContextEngine.estimateTokenCount(currentPayload)}
                      </span>
                    </div>
                    <div className="p-2 bg-[#161b22] rounded border border-[#21262d]">
                      <span className="text-[10px] text-[#8b949e] block">Transfer Time</span>
                      <span className="text-xs font-medium text-[#c9d1d9]">
                        {formatTimestamp(diagnostics.lastPayloadMetadata?.timestamp || null)}
                      </span>
                    </div>
                  </div>

                  <div className="text-[11px] text-[#8b949e]">
                    Bridges formatted context payload directly to the Research Assistant query engine.
                  </div>
                </div>

                {/* Stage 4: Research Model Response */}
                <div className="bg-[#0d1117] border border-[#30363d] rounded-xl p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-white flex items-center gap-2">
                      <Cpu className="w-4 h-4 text-purple-400" />
                      4. Research Response Stage
                    </span>
                    <span className={`text-[10px] font-mono px-2 py-0.5 rounded border uppercase font-medium ${
                      diagnostics.researchResponseStatus === 'completed'
                        ? 'bg-emerald-950 text-emerald-300 border-emerald-800'
                        : diagnostics.researchResponseStatus === 'streaming'
                        ? 'bg-purple-950 text-purple-300 border-purple-800 animate-pulse'
                        : diagnostics.researchResponseStatus === 'failed'
                        ? 'bg-rose-950 text-rose-300 border-rose-800'
                        : 'bg-[#21262d] text-[#8b949e] border-[#30363d]'
                    }`}>
                      {diagnostics.researchResponseStatus}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-xs font-mono">
                    <div className="p-2 bg-[#161b22] rounded border border-[#21262d]">
                      <span className="text-[10px] text-[#8b949e] block">Execution Pipeline</span>
                      <span className="text-xs font-bold text-white capitalize">{isMockMode ? 'Mock Engine' : 'Live BYOK Model'}</span>
                    </div>
                    <div className="p-2 bg-[#161b22] rounded border border-[#21262d]">
                      <span className="text-[10px] text-[#8b949e] block">API Errors</span>
                      <span className={`text-base font-bold ${diagnostics.errors.length > 0 ? 'text-rose-400' : 'text-emerald-400'}`}>
                        {diagnostics.errors.length}
                      </span>
                    </div>
                  </div>

                  <div className="text-[11px] text-[#8b949e]">
                    Evaluates context payload and renders architectural analysis to user.
                  </div>
                </div>
              </div>

              {/* Error Log Section */}
              {diagnostics.errors.length > 0 ? (
                <div className="bg-[#0d1117] border border-rose-900/60 rounded-xl p-3.5 space-y-2">
                  <span className="text-xs font-semibold text-rose-400 flex items-center gap-1.5 font-mono">
                    <AlertCircle className="w-4 h-4 text-rose-500" /> Pipeline Errors Log
                  </span>
                  <div className="space-y-1.5">
                    {diagnostics.errors.map((err) => (
                      <div key={err.id} className="p-2 bg-rose-950/30 border border-rose-800/40 rounded text-xs text-rose-300 font-mono">
                        [{new Date(err.timestamp).toLocaleTimeString()}] [{err.stage.toUpperCase()}]: {err.message}
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="p-3 bg-[#0d1117] border border-[#21262d] rounded-xl flex items-center justify-between text-xs text-[#8b949e]">
                  <span className="flex items-center gap-2 text-emerald-400">
                    <CheckCircle2 className="w-4 h-4" /> 0 pipeline errors recorded. Bridge is functioning nominally.
                  </span>
                  <span className="font-mono text-[10px]">Verified pipeline</span>
                </div>
              )}
            </div>
          )}

          {/* TAB 2: CAPTURED EVENTS STREAM */}
          {activeTab === 'events' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs text-[#8b949e]">
                <span>Telemetry stream of all events processed by SharedContextEngine</span>
                <span className="font-mono">Total: {(sharedContext.events || []).length} events</span>
              </div>

              <div className="space-y-2 max-h-[50vh] overflow-y-auto">
                {(sharedContext.events || []).slice().reverse().map((evt) => (
                  <div
                    key={evt.id}
                    className="p-3 bg-[#0d1117] border border-[#21262d] hover:border-[#30363d] rounded-xl text-xs space-y-1 transition-colors font-mono"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className={`px-2 py-0.5 rounded text-[10px] uppercase font-bold border ${
                          evt.type.includes('error') ? 'bg-rose-950 text-rose-400 border-rose-800' :
                          evt.type.includes('created') ? 'bg-emerald-950 text-emerald-400 border-emerald-800' :
                          evt.type.includes('modified') ? 'bg-blue-950 text-blue-400 border-blue-800' :
                          evt.type.includes('completed') ? 'bg-purple-950 text-purple-400 border-purple-800' :
                          'bg-[#161b22] text-[#8b949e] border-[#30363d]'
                        }`}>
                          {evt.type.replace('_', ' ')}
                        </span>
                        <span className="text-white font-medium">{evt.description}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className={`text-[9px] px-1.5 py-0.2 rounded border ${
                          evt.isMock ? 'bg-amber-950/60 text-amber-400 border-amber-800/60' : 'bg-emerald-950/60 text-emerald-400 border-emerald-800/60'
                        }`}>
                          {evt.isMock ? 'SIMULATED' : 'LIVE'}
                        </span>
                        <span className="text-[10px] text-[#6e7681]">
                          {new Date(evt.timestamp).toLocaleTimeString()}
                        </span>
                      </div>
                    </div>
                    {evt.data && (
                      <div className="text-[10px] text-[#8b949e] bg-[#161b22] p-1.5 rounded mt-1 overflow-x-auto">
                        {JSON.stringify(evt.data)}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 3: DEVELOPER PAYLOAD INSPECTOR */}
          {activeTab === 'payload' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-xs font-semibold text-white">
                    Exact Context Payload Transferred to Research Model
                  </h3>
                  <p className="text-[11px] text-[#8b949e]">
                    This is the raw, structured string injected across the bridge into the Research Assistant.
                  </p>
                </div>
                <button
                  onClick={handleCopyPayload}
                  className="flex items-center gap-1.5 px-3 py-1 bg-blue-600 hover:bg-blue-500 text-white rounded text-xs font-medium transition-colors"
                >
                  {copiedPayload ? <Check className="w-3.5 h-3.5 text-emerald-300" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedPayload ? 'Copied!' : 'Copy Raw Payload'}</span>
                </button>
              </div>

              <div className="p-3 bg-[#0d1117] border border-[#30363d] rounded-xl">
                <pre className="text-[11px] text-[#c9d1d9] font-mono whitespace-pre-wrap break-all max-h-[50vh] overflow-y-auto leading-relaxed">
                  {currentPayload}
                </pre>
              </div>
            </div>
          )}

        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-[#21262d] bg-[#0d1117] flex items-center justify-between text-xs text-[#8b949e]">
          <span>Dual AI Workspace Shared Context Engine v2.0</span>
          <button
            onClick={() => setIsDiagnosticsOpen(false)}
            className="px-4 py-1.5 bg-[#21262d] hover:bg-[#30363d] text-white rounded-lg transition-colors"
          >
            Close Diagnostics
          </button>
        </div>

      </div>
    </div>
  );
};
