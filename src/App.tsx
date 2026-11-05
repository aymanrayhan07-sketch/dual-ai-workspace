import React, { useState } from 'react';
import { AppTitleBar } from './components/layout/AppTitleBar';
import { ResizableSplitter } from './components/layout/ResizableSplitter';
import { CodingAgentWorkspace } from './components/panels/CodingAgentWorkspace';
import { ResearchWorkspace } from './components/panels/ResearchWorkspace';
import { SharedContextInspector } from './components/shared-context/SharedContextInspector';
import { SettingsModal } from './components/settings/SettingsModal';
import { AuthModal } from './components/auth/AuthModal';
import { ConversationHistoryDrawer } from './components/chat/ConversationHistoryDrawer';
import { ErrorBoundary } from './components/common/ErrorBoundary';
import { useWorkspaceStore } from './stores/workspaceStore';

export const App: React.FC = () => {
  const { 
    splitRatio, 
    coderSessions, 
    activeCoderSessionId, 
    switchCoderSession, 
    createCoderSession, 
    deleteCoderSession,
    researchSessions,
    activeResearchSessionId,
    switchResearchSession,
    createResearchSession,
    deleteResearchSession,
    isSettingsOpen,
    setIsSettingsOpen,
    isContextInspectorOpen,
    setIsContextInspectorOpen
  } = useWorkspaceStore();

  const [isCoderHistoryOpen, setIsCoderHistoryOpen] = useState(false);
  const [isResearchHistoryOpen, setIsResearchHistoryOpen] = useState(false);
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
      {/* 2. DUAL SPLIT-SCREEN WORKSPACE CONTAINER                       */}
      {/* ============================================================== */}
      <div className="flex-1 flex flex-row overflow-hidden relative">
        {/* ============================================================ */}
        {/* LEFT WORKSPACE: CODING AGENT WORKSPACE (50%)                 */}
        {/* ============================================================ */}
        <div
          style={{ width: `${splitRatio}%` }}
          className="h-full flex flex-col overflow-hidden min-w-[340px] border-r border-[#30363d] bg-[#0d1117]"
        >
          <ErrorBoundary fallbackTitle="Coding Agent Workspace Error">
            <CodingAgentWorkspace
              onToggleHistory={() => setIsCoderHistoryOpen(true)}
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
          className="h-full flex flex-col overflow-hidden min-w-[340px] bg-[#0d1117]"
        >
          <ErrorBoundary fallbackTitle="Research Assistant Workspace Error">
            <ResearchWorkspace
              onToggleHistory={() => setIsResearchHistoryOpen(true)}
            />
          </ErrorBoundary>
        </div>
      </div>

      {/* ============================================================== */}
      {/* MODALS & DRAWERS                                               */}
      {/* ============================================================== */}
      <SharedContextInspector />
      <SettingsModal />
      <AuthModal isOpen={isAuthOpen} onClose={() => setIsAuthOpen(false)} />

      {/* Coding Agent History Drawer */}
      <ConversationHistoryDrawer
        isOpen={isCoderHistoryOpen}
        onClose={() => setIsCoderHistoryOpen(false)}
        panelType="coding_agent"
        sessions={coderSessions}
        activeSessionId={activeCoderSessionId}
        onSelectSession={switchCoderSession}
        onCreateSession={createCoderSession}
        onDeleteSession={deleteCoderSession}
      />

      {/* Research Assistant History Drawer */}
      <ConversationHistoryDrawer
        isOpen={isResearchHistoryOpen}
        onClose={() => setIsResearchHistoryOpen(false)}
        panelType="research_assistant"
        sessions={researchSessions}
        activeSessionId={activeResearchSessionId}
        onSelectSession={switchResearchSession}
        onCreateSession={createResearchSession}
        onDeleteSession={deleteResearchSession}
      />
    </div>
  );
};

export default App;
