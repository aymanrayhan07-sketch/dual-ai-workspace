import React, { useState } from 'react';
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
import { DesktopBridgeService } from './services/desktopBridgeService';
import { AlertTriangle } from 'lucide-react';

export const App: React.FC = () => {
  const { 
    splitRatio, 
    isSettingsOpen, 
    setIsSettingsOpen, 
    isContextInspectorOpen, 
    setIsContextInspectorOpen 
  } = useWorkspaceStore();

  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [showBrowserNotice, setShowBrowserNotice] = useState(true);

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
      {/* BROWSER PREVIEW MODE BANNER (SUBTLE & DISMISSIBLE)             */}
      {/* ============================================================== */}
      {!DesktopBridgeService.isElectron() && showBrowserNotice && (
        <div className="bg-amber-950/30 border-b border-amber-500/20 text-amber-200/90 px-4 py-1.5 text-xs flex items-center justify-between z-40 font-sans backdrop-blur-md flex-shrink-0 animate-in fade-in duration-200">
          <div className="flex items-center gap-2 text-[11px]">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse flex-shrink-0 shadow-[0_0_8px_rgba(251,191,36,0.8)]" />
            <span>
              <strong className="text-amber-100 font-medium">Browser Preview:</strong> Running in web sandbox with mock filesystem and simulated BYOK calls. Open via Electron desktop build for OS safeStorage and live terminal access.
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-[10px] bg-amber-900/40 px-2 py-0.5 rounded border border-amber-700/50 text-amber-300 font-mono">
              Web Sandbox
            </span>
            <button
              onClick={() => setShowBrowserNotice(false)}
              className="text-amber-400/60 hover:text-amber-200 text-xs px-1.5 py-0.5 rounded hover:bg-amber-900/30 transition-colors"
              title="Dismiss warning banner"
            >
              ✕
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
