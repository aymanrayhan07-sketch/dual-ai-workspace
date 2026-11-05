import React, { useState } from 'react';
import { AntigravityHeader } from './components/layout/AntigravityHeader';
import { ChatGPTHeader } from './components/layout/ChatGPTHeader';
import { ResizableSplitter } from './components/layout/ResizableSplitter';
import { AntigravityCodingPanel } from './components/panels/AntigravityCodingPanel';
import { AntigravityFileViewDrawer } from './components/panels/AntigravityFileViewDrawer';
import { AntigravityTerminalDrawer } from './components/panels/AntigravityTerminalDrawer';
import { ChatGPTResearchPanel } from './components/panels/ChatGPTResearchPanel';
import { ChatGPTVoiceModal } from './components/chat/ChatGPTVoiceModal';
import { ChatGPTUpgradeModal } from './components/chat/ChatGPTUpgradeModal';
import { SharedContextInspector } from './components/shared-context/SharedContextInspector';
import { SettingsModal } from './components/settings/SettingsModal';
import { InstallIDEModal } from './components/layout/InstallIDEModal';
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
    setIsSettingsOpen,
    setIsContextInspectorOpen,
    setResearchInput
  } = useWorkspaceStore();

  const [isFileViewOpen, setIsFileViewOpen] = useState(false);
  const [isTerminalOpen, setIsTerminalOpen] = useState(false);
  const [isAntigravityHistoryOpen, setIsAntigravityHistoryOpen] = useState(false);
  const [isChatGPTSidebarOpen, setIsChatGPTSidebarOpen] = useState(false);
  const [isIDEModalOpen, setIsIDEModalOpen] = useState(false);
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [isVoiceModalOpen, setIsVoiceModalOpen] = useState(false);
  const [isUpgradeModalOpen, setIsUpgradeModalOpen] = useState(false);

  return (
    <div className="h-screen w-screen flex flex-row bg-[#0b0e14] text-[#e3e3e3] overflow-hidden select-none font-sans">
      {/* ============================================================== */}
      {/* LEFT WINDOW: GOOGLE ANTIGRAVITY CODING AGENT WORKSPACE         */}
      {/* ============================================================== */}
      <div
        style={{ width: `${splitRatio}%` }}
        className="h-full flex flex-col overflow-hidden min-w-[340px] border-r border-[#282a2d] bg-[#131314] relative"
      >
        <ErrorBoundary fallbackTitle="Antigravity Window Error">
          {/* Antigravity Titlebar & Navigation Toolbar */}
          <AntigravityHeader
            onToggleFileView={() => setIsFileViewOpen(!isFileViewOpen)}
            onToggleTerminal={() => setIsTerminalOpen(!isTerminalOpen)}
            onToggleIDEModal={() => setIsIDEModalOpen(true)}
            onOpenSettings={() => setIsSettingsOpen(true)}
          />

          {/* Antigravity Main Chat Stream & Signature Input Box */}
          <div className="flex-1 overflow-hidden relative">
            <AntigravityCodingPanel />

            {/* Antigravity File View Explorer Drawer */}
            <AntigravityFileViewDrawer
              isOpen={isFileViewOpen}
              onClose={() => setIsFileViewOpen(false)}
            />

            {/* Antigravity Terminal Runner Drawer */}
            <AntigravityTerminalDrawer
              isOpen={isTerminalOpen}
              onClose={() => setIsTerminalOpen(false)}
            />
          </div>
        </ErrorBoundary>
      </div>

      {/* ============================================================== */}
      {/* DRAGGABLE RESIZER SPLITTER                                      */}
      {/* ============================================================== */}
      <ResizableSplitter />

      {/* ============================================================== */}
      {/* RIGHT WINDOW: OFFICIAL CHATGPT RESEARCH ASSISTANT              */}
      {/* ============================================================== */}
      <div
        style={{ width: `${100 - splitRatio}%` }}
        className="h-full flex flex-col overflow-hidden min-w-[340px] bg-[#212121] relative"
      >
        <ErrorBoundary fallbackTitle="ChatGPT Window Error">
          {/* ChatGPT Titlebar & Navigation Toolbar */}
          <ChatGPTHeader
            onToggleSidebar={() => setIsChatGPTSidebarOpen(true)}
            onNewChat={createResearchSession}
            onOpenUpgrade={() => setIsUpgradeModalOpen(true)}
            onOpenContextInspector={() => setIsContextInspectorOpen(true)}
            onOpenSettings={() => setIsSettingsOpen(true)}
          />

          {/* ChatGPT Main Chat Stream & Signature Pill Input Box */}
          <div className="flex-1 overflow-hidden relative">
            <ChatGPTResearchPanel 
              onOpenVoiceModal={() => setIsVoiceModalOpen(true)}
            />
          </div>
        </ErrorBoundary>
      </div>

      {/* ============================================================== */}
      {/* MODALS & DRAWERS                                               */}
      {/* ============================================================== */}
      <SharedContextInspector />
      <SettingsModal />
      <InstallIDEModal isOpen={isIDEModalOpen} onClose={() => setIsIDEModalOpen(false)} />
      <AuthModal isOpen={isAuthOpen} onClose={() => setIsAuthOpen(false)} />
      
      {/* ChatGPT Voice Mode Modal */}
      <ChatGPTVoiceModal
        isOpen={isVoiceModalOpen}
        onClose={() => setIsVoiceModalOpen(false)}
        onTranscript={(text) => {
          setResearchInput(text);
        }}
      />

      {/* ChatGPT Upgrade Modal */}
      <ChatGPTUpgradeModal
        isOpen={isUpgradeModalOpen}
        onClose={() => setIsUpgradeModalOpen(false)}
      />

      {/* Antigravity History Drawer */}
      <ConversationHistoryDrawer
        isOpen={isAntigravityHistoryOpen}
        onClose={() => setIsAntigravityHistoryOpen(false)}
        panelType="coding_agent"
        sessions={coderSessions}
        activeSessionId={activeCoderSessionId}
        onSelectSession={switchCoderSession}
        onCreateSession={createCoderSession}
        onDeleteSession={deleteCoderSession}
      />

      {/* ChatGPT History Drawer */}
      <ConversationHistoryDrawer
        isOpen={isChatGPTSidebarOpen}
        onClose={() => setIsChatGPTSidebarOpen(false)}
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
