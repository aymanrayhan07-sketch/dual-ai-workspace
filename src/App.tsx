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

  return (
    <div className="h-screen w-screen flex flex-col bg-[#0d1117] text-[#c9d1d9] overflow-hidden select-none font-sans">
      {/* ============================================================== */}
      {/* 1. UNIFIED APPLICATION TITLE BAR                               */}
      {/* ============================================================== */}
      <AppTitleBar
        onOpenSettings={() => setIsSettingsOpen(true)}
        onOpenContextInspector={() => setIsContextInspectorOpen(true)}
        onOpenAuth={() => setIsAuthOpen(true)}
      />

      {/* ============================================================== */}
      {/* BROWSER PREVIEW MODE BANNER (FILES & AI CALLS NOT REAL HERE)   */}
      {/* ============================================================== */}
      {!DesktopBridgeService.isElectron() && (
        <div className="bg-amber-950 border-b border-amber-600/70 text-amber-200 px-4 py-1.5 text-xs flex items-center justify-between z-40 font-mono shadow-sm flex-shrink-0">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse flex-shrink-0" />
            <span>
              <strong>BROWSER PREVIEW MODE:</strong> Local filesystem access and live BYOK AI calls are simulated in a browser. Run the <strong>Electron desktop application</strong> for native OS safeStorage and live operations.
            </span>
          </div>
          <span className="text-[10px] bg-amber-900/80 px-2 py-0.5 rounded border border-amber-700 text-amber-300 whitespace-nowrap ml-3">
            Simulated Sandbox
          </span>
        </div>
      )}

      {/* ============================================================== */}
      {/* 2. DUAL SPLIT-SCREEN WORKSPACE CONTAINER                       */}
      {/* ============================================================== */}
      <div className="flex-1 flex flex-row overflow-hidden relative">
        {/* ============================================================ */}
        {/* LEFT WORKSPACE: CODING AGENT WORKSPACE (50%)                 */}
        {/* ============================================================ */}
        <div
          style={{ width: `${splitRatio}%` }}
          className="h-full flex flex-col overflow-hidden min-w-[360px] border-r border-[#30363d] bg-[#0d1117]"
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
          className="h-full flex flex-col overflow-hidden min-w-[360px] bg-[#0d1117]"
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
