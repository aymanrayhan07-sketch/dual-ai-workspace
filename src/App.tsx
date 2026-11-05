import React from 'react';
import { WorkspaceHeader } from './components/layout/WorkspaceHeader';
import { WorkspaceStatusBar } from './components/layout/WorkspaceStatusBar';
import { ResizableSplitter } from './components/layout/ResizableSplitter';
import { CodingAgentPanel } from './components/panels/CodingAgentPanel';
import { ResearchAssistantPanel } from './components/panels/ResearchAssistantPanel';
import { SharedContextInspector } from './components/shared-context/SharedContextInspector';
import { SettingsModal } from './components/settings/SettingsModal';
import { ErrorBoundary } from './components/common/ErrorBoundary';
import { useWorkspaceStore } from './stores/workspaceStore';

export const App: React.FC = () => {
  const { splitRatio } = useWorkspaceStore();

  return (
    <div className="h-screen w-screen flex flex-col bg-[#0b0e14] text-[#e6edf3] overflow-hidden select-none">
      {/* 1. Global Header */}
      <ErrorBoundary fallbackTitle="Workspace Header Error">
        <WorkspaceHeader />
      </ErrorBoundary>

      {/* 2. Dual Side-by-Side Split Workspace */}
      <main className="flex-1 flex flex-row overflow-hidden relative">
        {/* LEFT PANEL: Autonomous Coding Agent */}
        <div
          style={{ width: `${splitRatio}%` }}
          className="h-full flex flex-col overflow-hidden min-w-[320px]"
        >
          <ErrorBoundary fallbackTitle="Coding Agent Panel Error">
            <CodingAgentPanel />
          </ErrorBoundary>
        </div>

        {/* DRAGGABLE RESIZER */}
        <ResizableSplitter />

        {/* RIGHT PANEL: AI Research Assistant */}
        <div
          style={{ width: `${100 - splitRatio}%` }}
          className="h-full flex flex-col overflow-hidden min-w-[320px]"
        >
          <ErrorBoundary fallbackTitle="Research Assistant Panel Error">
            <ResearchAssistantPanel />
          </ErrorBoundary>
        </div>
      </main>

      {/* 3. Global Status Bar */}
      <ErrorBoundary fallbackTitle="Status Bar Error">
        <WorkspaceStatusBar />
      </ErrorBoundary>

      {/* 4. Modals */}
      <SharedContextInspector />
      <SettingsModal />
    </div>
  );
};

export default App;
