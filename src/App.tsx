import React, { useState, useEffect } from 'react';
import { AppTitleBar } from './components/layout/AppTitleBar';
import { ResizableSplitter } from './components/layout/ResizableSplitter';
import { CodingAgentWorkspace } from './components/panels/CodingAgentWorkspace';
import { ResearchWorkspace } from './components/panels/ResearchWorkspace';
import { SharedContextInspector } from './components/shared-context/SharedContextInspector';
import { SettingsModal } from './components/settings/SettingsModal';
import { AuthModal } from './components/auth/AuthModal';
import { QuickFileFinderModal } from './components/navigation/QuickFileFinderModal';
import { BridgeDiagnosticsModal } from './components/diagnostics/BridgeDiagnosticsModal';
import { ErrorBoundary } from './components/common/ErrorBoundary';
import { useWorkspaceStore } from './stores/workspaceStore';
import { KeyRound, X } from 'lucide-react';

export const App: React.FC = () => {
  const { 
    splitRatio, 
    setIsSettingsOpen, 
    setIsContextInspectorOpen,
    configuredProviders,
    refreshConfiguredProviders,
    isMockMode,
  } = useWorkspaceStore();

  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [dismissSetupBanner, setDismissSetupBanner] = useState(false);

  useEffect(() => {
    refreshConfiguredProviders();
  }, [refreshConfiguredProviders]);

  const hasAnyProviderKey = Object.values(configuredProviders).some(Boolean);

  return (
    <div className="h-screen w-screen flex flex-col bg-[#09090b] text-zinc-100 overflow-hidden select-none font-sans antialiased">
      {/* ============================================================== */}
      {/* 1. UNIFIED APPLICATION TITLE BAR                               */}
      {/* ============================================================== */}
      <AppTitleBar
        onOpenSettings={() => setIsSettingsOpen(true)}
        onOpenContextInspector={() => setIsContextInspectorOpen(true)}
        onOpenAuth={() => setIsAuthOpen(true)}
      />

      {/* ============================================================== */}
      {/* FIRST-RUN BYOK ONBOARDING BAR (ONLY IF NO KEYS CONFIGURED)     */}
      {/* ============================================================== */}
      {!isMockMode && !hasAnyProviderKey && !dismissSetupBanner && (
        <div className="bg-indigo-950/35 border-b border-indigo-500/25 text-indigo-200 px-4 py-1.5 text-xs flex items-center justify-between z-40 font-sans backdrop-blur-md flex-shrink-0 animate-in fade-in duration-200">
          <div className="flex items-center gap-2 text-[11px]">
            <KeyRound className="w-3.5 h-3.5 text-indigo-400 flex-shrink-0" />
            <span>
              <strong className="text-white font-medium">Ready to Launch:</strong> Add at least one API key (Anthropic, OpenAI, Gemini, or OpenRouter) to activate live AI agents.
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setIsSettingsOpen(true)}
              className="px-2.5 py-0.5 rounded-md bg-indigo-600 hover:bg-indigo-500 text-white text-[11px] font-medium transition-colors shadow-sm"
            >
              Configure API Keys
            </button>
            <button
              onClick={() => setDismissSetupBanner(true)}
              className="text-indigo-400/70 hover:text-white p-0.5 rounded hover:bg-white/[0.06] transition-colors"
              title="Dismiss"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* 2. DUAL SPLIT-SCREEN WORKSPACE CONTAINER                       */}
      {/* ============================================================== */}
      <div className="flex-1 flex flex-row overflow-hidden relative bg-[#09090b]">
        {/* ============================================================ */}
        {/* LEFT WORKSPACE: CODING AGENT WORKSPACE (50%)                 */}
        {/* ============================================================ */}
        <div
          style={{ width: `${splitRatio}%` }}
          className="h-full flex flex-col overflow-hidden min-w-[360px] bg-[#0c0d12]"
        >
          <ErrorBoundary fallbackTitle="Coding Agent Workspace Error">
            <CodingAgentWorkspace
              onOpenSettings={() => setIsSettingsOpen(true)}
            />
          </ErrorBoundary>
        </div>

        {/* ============================================================ */}
        {/* DRAGGABLE RESIZER SPLITTER                                    */}
        {/* ============================================================ */}
        <ResizableSplitter />

        {/* ============================================================ */}
        {/* RIGHT WORKSPACE: RESEARCH AI ASSISTANT (50%)                 */}
        {/* ============================================================ */}
        <div
          style={{ width: `${100 - splitRatio}%` }}
          className="h-full flex flex-col overflow-hidden min-w-[360px] bg-[#0c0d12]"
        >
          <ErrorBoundary fallbackTitle="Research Assistant Workspace Error">
            <ResearchWorkspace
              onOpenAuth={() => setIsAuthOpen(true)}
              onOpenSettings={() => setIsSettingsOpen(true)}
              onOpenContextInspector={() => setIsContextInspectorOpen(true)}
            />
          </ErrorBoundary>
        </div>
      </div>

      {/* ============================================================== */}
      {/* GLOBAL MODALS & DIALOGS                                        */}
      {/* ============================================================== */}
      <SharedContextInspector />
      <BridgeDiagnosticsModal />
      <SettingsModal />
      <AuthModal isOpen={isAuthOpen} onClose={() => setIsAuthOpen(false)} />
      <QuickFileFinderModal />
    </div>
  );
};

export default App;
