import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { 
  AIProvider, 
  ChatMessage, 
  ExecutionStatus, 
  ModelOption, 
  SharedProjectContext, 
  ConversationSession,
  AgentEvent,
  BridgeDiagnosticsState,
  WorkspaceOperatingMode,
  ToolCallItem
} from '../types';
import { DEFAULT_MODELS } from '../constants/models';
import { ModelRegistryService } from '../services/modelRegistryService';
import { KeyVaultService } from '../services/keyVaultService';
import { DesktopBridgeService } from '../services/desktopBridgeService';
import { SharedContextEngine } from '../services/sharedContextEngine';

export interface EditorFile {
  path: string;
  name: string;
  content: string;
  isDirty: boolean;
}

export type CoderViewMode = 'chat' | 'files' | 'editor' | 'terminal' | 'preview';
export type CoderUtilityTool = 'review' | 'files' | 'terminal' | 'browser' | 'artifacts' | 'tasks';

interface WorkspaceState {
  // Layout State
  splitRatio: number;
  setSplitRatio: (ratio: number) => void;
  maximizedPanel: 'none' | 'coding_agent' | 'research_assistant';
  setMaximizedPanel: (panel: 'none' | 'coding_agent' | 'research_assistant') => void;
  toggleMaximizedPanel: (panel: 'coding_agent' | 'research_assistant') => void;
  isSettingsOpen: boolean;
  setIsSettingsOpen: (open: boolean) => void;
  isContextInspectorOpen: boolean;
  setIsContextInspectorOpen: (open: boolean) => void;

  // Navigation & Sidebars State
  isLeftSidebarOpen: boolean;
  setIsLeftSidebarOpen: (open: boolean) => void;
  isLeftUtilityOpen: boolean;
  setIsLeftUtilityOpen: (open: boolean) => void;
  activeLeftUtility: CoderUtilityTool;
  setActiveLeftUtility: (tool: CoderUtilityTool) => void;
  isRightSidebarOpen: boolean;
  setIsRightSidebarOpen: (open: boolean) => void;
  isQuickFileFinderOpen: boolean;
  setIsQuickFileFinderOpen: (open: boolean) => void;
  
  // Project Info
  activeProjectName: string;
  activeProjectPath: string;
  setActiveProject: (name: string, path: string) => void;

  // Coding Agent (Left Panel) State
  coderProvider: AIProvider;
  setCoderProvider: (provider: AIProvider) => void;
  coderModel: string;
  setCoderModel: (modelId: string) => void;
  coderInput: string;
  setCoderInput: (input: string) => void;
  coderMessages: ChatMessage[];
  addCoderMessage: (msg: Omit<ChatMessage, 'id' | 'timestamp'>) => void;
  updateLastCoderMessage: (content: string, isStreaming?: boolean, toolCalls?: ToolCallItem[]) => void;
  clearCoderMessages: () => void;
  coderStatus: ExecutionStatus;
  setCoderStatus: (status: ExecutionStatus) => void;
  coderIsStreaming: boolean;
  setCoderIsStreaming: (streaming: boolean) => void;
  coderSessions: ConversationSession[];
  activeCoderSessionId: string;
  switchCoderSession: (id: string) => void;
  createCoderSession: () => void;
  renameCoderSession: (id: string, newTitle: string) => void;
  deleteCoderSession: (id: string) => void;
  archiveCoderSession: (id: string) => void;
  coderViewMode: CoderViewMode;
  setCoderViewMode: (mode: CoderViewMode) => void;

  // Code Editor State
  openFiles: EditorFile[];
  activeEditorPath: string | null;
  openFileInEditor: (path: string, content?: string) => Promise<void>;
  closeEditorFile: (path: string) => void;
  updateEditorFileContent: (path: string, content: string) => void;
  saveEditorFile: (path: string) => Promise<boolean>;

  // Web Preview State
  previewUrl: string;
  setPreviewUrl: (url: string) => void;

  // Research Assistant (Right Panel) State
  researchProvider: AIProvider;
  setResearchProvider: (provider: AIProvider) => void;
  researchModel: string;
  setResearchModel: (modelId: string) => void;
  researchInput: string;
  setResearchInput: (input: string) => void;
  researchMessages: ChatMessage[];
  addResearchMessage: (msg: Omit<ChatMessage, 'id' | 'timestamp'>) => void;
  updateLastResearchMessage: (
    content: string, 
    isStreaming?: boolean, 
    recommendationPayload?: ChatMessage['recommendationPayload'],
    thoughtProcess?: string[],
    isDeepThinking?: boolean
  ) => void;
  clearResearchMessages: () => void;
  researchStatus: 'idle' | 'thinking';
  setResearchStatus: (status: 'idle' | 'thinking') => void;
  researchIsStreaming: boolean;
  setResearchIsStreaming: (streaming: boolean) => void;
  researchSessions: ConversationSession[];
  activeResearchSessionId: string;
  switchResearchSession: (id: string) => void;
  createResearchSession: () => void;
  renameResearchSession: (id: string, newTitle: string) => void;
  deleteResearchSession: (id: string) => void;
  archiveResearchSession: (id: string) => void;

  // Shared Project Context State
  sharedContext: SharedProjectContext;
  updateSharedContext: (partial: Partial<SharedProjectContext>) => void;
  sendRecommendationToCoder: (recommendationId: string) => void;
  recordAgentEvent: (event: Omit<AgentEvent, 'id' | 'timestamp'>) => void;
  resetSharedSession: () => void;

  // Operating Mode (Demo Mode / LLM Test Mode / Full Integration Mode) & Diagnostics State
  workspaceMode: WorkspaceOperatingMode;
  setWorkspaceMode: (mode: WorkspaceOperatingMode) => void;
  isMockMode: boolean;
  setIsMockMode: (mock: boolean) => void;
  isDiagnosticsOpen: boolean;
  setIsDiagnosticsOpen: (open: boolean) => void;
  diagnostics: BridgeDiagnosticsState;
  updateDiagnostics: (partial: Partial<BridgeDiagnosticsState>) => void;

  // BYOK Settings & Dynamic Models (safeStorage isolation)
  configuredProviders: Record<AIProvider, boolean>;
  hasApiKey: (provider: AIProvider) => boolean;
  saveApiKey: (provider: AIProvider, key: string) => Promise<boolean>;
  deleteApiKey: (provider: AIProvider) => Promise<boolean>;
  refreshConfiguredProviders: () => Promise<void>;
  apiKeys: Record<AIProvider, string>;
  setApiKey: (provider: AIProvider, key: string) => void;
  models: ModelOption[];
  setModels: (models: ModelOption[]) => void;
  isFetchingModels: boolean;
  fetchModelsFromProviders: () => Promise<void>;
}

const initialContext: SharedProjectContext = {
  projectId: 'proj-default',
  projectName: 'dual-ai-workspace',
  rootPath: './workspace',
  projectObjective: 'Active Dual AI Workspace project connecting Coding Agent and Research Assistant',
  techStack: ['TypeScript', 'React', 'Node.js'],
  userOriginalRequests: [],
  requirements: [],
  filesTouched: [],
  featuresImplemented: [],
  featuresPending: [],
  currentExecutionStatus: 'idle',
  lastActionSummary: 'Workspace initialized and ready',
  errorsEncountered: [],
  events: [],
  unresolvedIssues: [],
  keyDecisions: [],
  recommendationsFromResearch: [],
  updatedAt: Date.now(),
};

const initialDiagnostics: BridgeDiagnosticsState = {
  eventCaptureStatus: 'idle',
  eventsCapturedCount: 0,
  lastEventTimestamp: null,
  contextGenerationStatus: 'pending',
  lastContextUpdateTimestamp: null,
  contextTransferStatus: 'idle',
  filesIncludedCount: 0,
  researchResponseStatus: 'idle',
  lastPayloadTransferred: null,
  errors: [],
};

const initialCoderMessages: ChatMessage[] = [];

const initialResearchMessages: ChatMessage[] = [];

const initialCoderSessions: ConversationSession[] = [
  {
    id: 'session-coder-1',
    title: 'Coding Agent Session',
    panelType: 'coding_agent',
    createdAt: Date.now(),
    updatedAt: Date.now(),
    messages: initialCoderMessages,
    modelUsed: 'claude-3-7-sonnet-20250219',
    providerUsed: 'anthropic',
  },
];

const initialResearchSessions: ConversationSession[] = [
  {
    id: 'session-res-1',
    title: 'Research & Architecture',
    panelType: 'research_assistant',
    createdAt: Date.now(),
    updatedAt: Date.now(),
    messages: initialResearchMessages,
    modelUsed: 'gpt-4o',
    providerUsed: 'openai',
  },
];

export const useWorkspaceStore = create<WorkspaceState>()(
  persist(
    (set, get) => ({
  splitRatio: 50,
  setSplitRatio: (ratio) => set({ splitRatio: Math.min(80, Math.max(20, ratio)) }),
  maximizedPanel: 'none',
  setMaximizedPanel: (panel) => set({ maximizedPanel: panel }),
  toggleMaximizedPanel: (panel) => set((state) => ({
    maximizedPanel: state.maximizedPanel === panel ? 'none' : panel,
  })),
  isSettingsOpen: false,
  setIsSettingsOpen: (open) => set({ isSettingsOpen: open }),
  isContextInspectorOpen: false,
  setIsContextInspectorOpen: (open) => set({ isContextInspectorOpen: open }),

  // Navigation & Sidebars State
  isLeftSidebarOpen: false,
  setIsLeftSidebarOpen: (open) => set({ 
    isLeftSidebarOpen: open,
    ...(open ? { isLeftUtilityOpen: false } : {})
  }),
  isLeftUtilityOpen: false,
  setIsLeftUtilityOpen: (open) => set({ 
    isLeftUtilityOpen: open,
    ...(open ? { isLeftSidebarOpen: false } : {})
  }),
  activeLeftUtility: 'review',
  setActiveLeftUtility: (tool) => set({ 
    activeLeftUtility: tool, 
    isLeftUtilityOpen: true,
    isLeftSidebarOpen: false 
  }),
  isRightSidebarOpen: false,
  setIsRightSidebarOpen: (open) => set({ isRightSidebarOpen: open }),
  isQuickFileFinderOpen: false,
  setIsQuickFileFinderOpen: (open) => set({ isQuickFileFinderOpen: open }),

  activeProjectName: 'dual-ai-workspace',
  activeProjectPath: './workspace',
  setActiveProject: (name, path) => set((state) => ({
    activeProjectName: name,
    activeProjectPath: path,
    sharedContext: {
      ...state.sharedContext,
      projectName: name,
      rootPath: path,
      updatedAt: Date.now(),
    },
  })),

  // Coding Agent State
  coderProvider: 'anthropic',
  setCoderProvider: (provider) => set({ coderProvider: provider }),
  coderModel: 'claude-3-7-sonnet-20250219',
  setCoderModel: (model) => set({ coderModel: model }),
  coderInput: '',
  setCoderInput: (input) => set({ coderInput: input }),
  coderMessages: initialCoderMessages,
  addCoderMessage: (msg) => {
    const newMessage: ChatMessage = {
      ...msg,
      id: `coder-msg-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
      timestamp: Date.now(),
    };
    set((state) => {
      const updatedMessages = [...state.coderMessages, newMessage];
      const updatedSessions = state.coderSessions.map((s) => {
        if (s.id !== state.activeCoderSessionId) return s;
        const shouldAutoTitle =
          newMessage.sender === 'user' &&
          state.coderMessages.filter((m) => m.sender === 'user').length === 0 &&
          (s.title.startsWith('Coding Session') || s.title.startsWith('Workspace Coding'));
        const nextTitle = shouldAutoTitle
          ? newMessage.content.replace(/\s+/g, ' ').trim().slice(0, 38) + (newMessage.content.trim().length > 38 ? '...' : '')
          : s.title;
        return { ...s, title: nextTitle || s.title, messages: updatedMessages, updatedAt: Date.now() };
      });
      return {
        coderMessages: updatedMessages,
        coderSessions: updatedSessions,
      };
    });
  },
  updateLastCoderMessage: (content, isStreaming = false, toolCalls) => {
    set((state) => {
      if (state.coderMessages.length === 0) return state;
      const msgs = [...state.coderMessages];
      const lastIndex = msgs.length - 1;
      msgs[lastIndex] = {
        ...msgs[lastIndex],
        content,
        isStreaming,
        ...(toolCalls !== undefined ? { toolCalls } : {}),
      };
      const updatedSessions = state.coderSessions.map((s) =>
        s.id === state.activeCoderSessionId
          ? { ...s, messages: msgs, updatedAt: Date.now() }
          : s
      );
      return { coderMessages: msgs, coderSessions: updatedSessions };
    });
  },
  clearCoderMessages: () => set((state) => {
    const updatedSessions = state.coderSessions.map((s) =>
      s.id === state.activeCoderSessionId
        ? { ...s, messages: [], updatedAt: Date.now() }
        : s
    );
    return { coderMessages: [], coderSessions: updatedSessions };
  }),
  coderStatus: 'idle',
  setCoderStatus: (status) => set({ coderStatus: status }),
  coderIsStreaming: false,
  setCoderIsStreaming: (streaming) => set({ coderIsStreaming: streaming }),
  coderSessions: initialCoderSessions,
  activeCoderSessionId: 'session-coder-1',
  switchCoderSession: (id) => {
    const session = get().coderSessions.find((s) => s.id === id);
    if (session) {
      set({
        activeCoderSessionId: id,
        coderMessages: session.messages,
        coderModel: session.modelUsed,
        coderProvider: session.providerUsed,
      });
    }
  },
  createCoderSession: () => {
    const newId = `session-coder-${Date.now()}`;
    const newSession: ConversationSession = {
      id: newId,
      title: `Coding Session #${get().coderSessions.length + 1}`,
      panelType: 'coding_agent',
      createdAt: Date.now(),
      updatedAt: Date.now(),
      messages: [],
      modelUsed: get().coderModel,
      providerUsed: get().coderProvider,
    };
    set((state) => ({
      coderSessions: [newSession, ...state.coderSessions],
      activeCoderSessionId: newId,
      coderMessages: [],
      coderViewMode: 'chat',
    }));
  },
  renameCoderSession: (id, newTitle) => {
    set((state) => ({
      coderSessions: state.coderSessions.map((s) =>
        s.id === id ? { ...s, title: newTitle.trim() || s.title, updatedAt: Date.now() } : s
      ),
    }));
  },
  deleteCoderSession: (id) => {
    set((state) => {
      const remaining = state.coderSessions.filter((s) => s.id !== id);
      if (remaining.length === 0) return state;
      const nextSession = remaining[0];
      return {
        coderSessions: remaining,
        activeCoderSessionId: state.activeCoderSessionId === id ? nextSession.id : state.activeCoderSessionId,
        coderMessages: state.activeCoderSessionId === id ? nextSession.messages : state.coderMessages,
      };
    });
  },
  archiveCoderSession: (id) => {
    set((state) => ({
      coderSessions: state.coderSessions.map((s) =>
        s.id === id ? { ...s, isArchived: !s.isArchived, updatedAt: Date.now() } : s
      ),
    }));
  },
  coderViewMode: 'chat',
  setCoderViewMode: (mode) => set({ coderViewMode: mode }),

  // Code Editor State
  openFiles: [],
  activeEditorPath: null,
  openFileInEditor: async (path, content) => {
    const existing = get().openFiles.find((f) => f.path === path);
    if (existing) {
      set({ activeEditorPath: path, coderViewMode: 'editor' });
      return;
    }

    let fileContent = content;
    if (fileContent === undefined) {
      try {
        const res = await DesktopBridgeService.readFile(path);
        fileContent = res.success && res.content !== undefined ? res.content : `// File: ${path}\n`;
      } catch {
        fileContent = `// File: ${path}\n`;
      }
    }

    const name = path.replace(/\\/g, '/').split('/').pop() || path;
    const newFile: EditorFile = {
      path,
      name,
      content: fileContent,
      isDirty: false,
    };

    set((state) => ({
      openFiles: [...state.openFiles, newFile],
      activeEditorPath: path,
      coderViewMode: 'editor',
    }));
  },
  closeEditorFile: (path) => {
    set((state) => {
      const remaining = state.openFiles.filter((f) => f.path !== path);
      const nextActive = state.activeEditorPath === path ? (remaining[0]?.path || null) : state.activeEditorPath;
      return {
        openFiles: remaining,
        activeEditorPath: nextActive,
      };
    });
  },
  updateEditorFileContent: (path, content) => {
    set((state) => ({
      openFiles: state.openFiles.map((f) =>
        f.path === path ? { ...f, content, isDirty: true } : f
      ),
    }));
  },
  saveEditorFile: async (path) => {
    const file = get().openFiles.find((f) => f.path === path);
    if (!file) return false;

    try {
      const res = await DesktopBridgeService.writeFile(path, file.content);
      if (res.success) {
        set((state) => ({
          openFiles: state.openFiles.map((f) =>
            f.path === path ? { ...f, isDirty: false } : f
          ),
        }));
        get().updateSharedContext({
          filesTouched: [
            ...get().sharedContext.filesTouched,
            {
              path,
              changeType: 'modified',
              timestamp: Date.now(),
              summary: `User edited and saved ${path}`,
            },
          ],
        });
        return true;
      }
      return false;
    } catch {
      return false;
    }
  },

  // Web Preview State
  previewUrl: typeof window !== 'undefined' ? window.location.origin : 'http://localhost:5174',
  setPreviewUrl: (url) => set({ previewUrl: url }),

  // Research Assistant State
  researchProvider: 'openai',
  setResearchProvider: (provider) => set({ researchProvider: provider }),
  researchModel: 'gpt-4o',
  setResearchModel: (model) => set({ researchModel: model }),
  researchInput: '',
  setResearchInput: (input) => set({ researchInput: input }),
  researchMessages: initialResearchMessages,
  addResearchMessage: (msg) => {
    const newMessage: ChatMessage = {
      ...msg,
      id: `research-msg-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
      timestamp: Date.now(),
    };
    set((state) => {
      const updatedMessages = [...state.researchMessages, newMessage];
      const updatedSessions = state.researchSessions.map((s) => {
        if (s.id !== state.activeResearchSessionId) return s;
        const shouldAutoTitle =
          newMessage.sender === 'user' &&
          state.researchMessages.filter((m) => m.sender === 'user').length === 0 &&
          (s.title.startsWith('Research Session') || s.title.startsWith('Architecture & Research'));
        const nextTitle = shouldAutoTitle
          ? newMessage.content.replace(/\s+/g, ' ').trim().slice(0, 38) + (newMessage.content.trim().length > 38 ? '...' : '')
          : s.title;
        return { ...s, title: nextTitle || s.title, messages: updatedMessages, updatedAt: Date.now() };
      });
      return {
        researchMessages: updatedMessages,
        researchSessions: updatedSessions,
      };
    });
  },
  updateLastResearchMessage: (content, isStreaming = false, recommendationPayload, thoughtProcess, isDeepThinking) => {
    set((state) => {
      if (state.researchMessages.length === 0) return state;
      const msgs = [...state.researchMessages];
      const lastIndex = msgs.length - 1;
      msgs[lastIndex] = {
        ...msgs[lastIndex],
        content,
        isStreaming,
        ...(recommendationPayload !== undefined ? { recommendationPayload } : {}),
        ...(thoughtProcess !== undefined ? { thoughtProcess } : {}),
        ...(isDeepThinking !== undefined ? { isDeepThinking } : {}),
      };
      const updatedSessions = state.researchSessions.map((s) =>
        s.id === state.activeResearchSessionId
          ? { ...s, messages: msgs, updatedAt: Date.now() }
          : s
      );
      return { researchMessages: msgs, researchSessions: updatedSessions };
    });
  },
  clearResearchMessages: () => set((state) => {
    const updatedSessions = state.researchSessions.map((s) =>
      s.id === state.activeResearchSessionId
        ? { ...s, messages: [], updatedAt: Date.now() }
        : s
    );
    return { researchMessages: [], researchSessions: updatedSessions };
  }),
  researchStatus: 'idle',
  setResearchStatus: (status) => set({ researchStatus: status }),
  researchIsStreaming: false,
  setResearchIsStreaming: (streaming) => set({ researchIsStreaming: streaming }),
  researchSessions: initialResearchSessions,
  activeResearchSessionId: 'session-res-1',
  switchResearchSession: (id) => {
    const session = get().researchSessions.find((s) => s.id === id);
    if (session) {
      set({
        activeResearchSessionId: id,
        researchMessages: session.messages,
        researchModel: session.modelUsed,
        researchProvider: session.providerUsed,
      });
    }
  },
  createResearchSession: () => {
    const newId = `session-research-${Date.now()}`;
    const newSession: ConversationSession = {
      id: newId,
      title: `Research Session #${get().researchSessions.length + 1}`,
      panelType: 'research_assistant',
      createdAt: Date.now(),
      updatedAt: Date.now(),
      messages: [],
      modelUsed: get().researchModel,
      providerUsed: get().researchProvider,
    };
    set((state) => ({
      researchSessions: [newSession, ...state.researchSessions],
      activeResearchSessionId: newId,
      researchMessages: [],
    }));
  },
  renameResearchSession: (id, newTitle) => {
    set((state) => ({
      researchSessions: state.researchSessions.map((s) =>
        s.id === id ? { ...s, title: newTitle.trim() || s.title, updatedAt: Date.now() } : s
      ),
    }));
  },
  deleteResearchSession: (id) => {
    set((state) => {
      const remaining = state.researchSessions.filter((s) => s.id !== id);
      if (remaining.length === 0) return state;
      const nextSession = remaining[0];
      return {
        researchSessions: remaining,
        activeResearchSessionId: state.activeResearchSessionId === id ? nextSession.id : state.activeResearchSessionId,
        researchMessages: state.activeResearchSessionId === id ? nextSession.messages : state.researchMessages,
      };
    });
  },
  archiveResearchSession: (id) => {
    set((state) => ({
      researchSessions: state.researchSessions.map((s) =>
        s.id === id ? { ...s, isArchived: !s.isArchived, updatedAt: Date.now() } : s
      ),
    }));
  },

  // Shared Project Context State
  sharedContext: initialContext,
  updateSharedContext: (partial) => {
    set((state) => {
      const nextContext = {
        ...state.sharedContext,
        ...partial,
        updatedAt: Date.now(),
      };
      return { 
        sharedContext: nextContext,
        diagnostics: {
          ...state.diagnostics,
          contextGenerationStatus: 'generated',
          lastContextUpdateTimestamp: Date.now(),
          filesIncludedCount: nextContext.filesTouched.length,
        }
      };
    });
  },
  sendRecommendationToCoder: (recommendationId) => {
    const state = get();
    const rec = state.sharedContext.recommendationsFromResearch.find((r) => r.id === recommendationId);
    if (!rec) return;

    const coderInstruction = `[Research Recommendation Approved]: ${rec.recommendation}\nRationale: ${rec.rationale}\nPlease implement this update in the workspace.`;
    state.setCoderInput(coderInstruction);

    state.updateSharedContext({
      recommendationsFromResearch: state.sharedContext.recommendationsFromResearch.map((r) =>
        r.id === recommendationId ? { ...r, status: 'approved_by_user' } : r
      ),
    });
  },
  recordAgentEvent: (eventInput) => {
    const { sharedContext, diagnostics } = get();
    const { updatedContext, updatedDiagnostics } = SharedContextEngine.processEvent(
      sharedContext,
      diagnostics,
      eventInput
    );
    set({
      sharedContext: updatedContext,
      diagnostics: updatedDiagnostics,
    });
  },
  resetSharedSession: () => {
    const timestamp = Date.now();
    set((state) => ({
      sharedContext: {
        ...initialContext,
        projectName: state.activeProjectName,
        rootPath: state.activeProjectPath,
        events: [],
        errorsEncountered: [],
        featuresImplemented: [],
        featuresPending: [],
        filesTouched: [],
        lastActionSummary: 'Workspace session reset',
        currentExecutionStatus: 'idle',
        updatedAt: timestamp,
      },
      diagnostics: {
        eventCaptureStatus: 'idle',
        eventsCapturedCount: 0,
        lastEventTimestamp: null,
        contextGenerationStatus: 'pending',
        lastContextUpdateTimestamp: timestamp,
        contextTransferStatus: 'idle',
        filesIncludedCount: 0,
        researchResponseStatus: 'idle',
        lastPayloadTransferred: null,
        errors: [],
      },
    }));
  },

  // Operating Mode (Full Integration / LLM Test / Demo Simulation) & Diagnostics State
  workspaceMode: 'full_integration',
  setWorkspaceMode: (mode) => set({
    workspaceMode: mode,
    isMockMode: mode === 'demo',
  }),
  isMockMode: false,
  setIsMockMode: (mock) => set({
    isMockMode: mock,
    workspaceMode: mock ? 'demo' : 'full_integration',
  }),
  isDiagnosticsOpen: false,
  setIsDiagnosticsOpen: (open) => set({ isDiagnosticsOpen: open }),
  diagnostics: initialDiagnostics,
  updateDiagnostics: (partial) => {
    set((state) => ({
      diagnostics: {
        ...state.diagnostics,
        ...partial,
      },
    }));
  },

  // BYOK Settings & Dynamic Models (safeStorage isolation)
  configuredProviders: {
    anthropic: false,
    openai: false,
    gemini: false,
    openrouter: false,
  },
  hasApiKey: (provider) => {
    return Boolean(get().configuredProviders[provider]);
  },
  saveApiKey: async (provider, key) => {
    const res = await KeyVaultService.saveKey(provider, key);
    const has = Boolean(key.trim());
    set((state) => ({
      configuredProviders: { ...state.configuredProviders, [provider]: has },
      apiKeys: { ...state.apiKeys, [provider]: has ? '[CONFIGURED_IN_KEYCHAIN]' : '' },
    }));
    return res.success;
  },
  deleteApiKey: async (provider) => {
    const res = await KeyVaultService.deleteKey(provider);
    set((state) => ({
      configuredProviders: { ...state.configuredProviders, [provider]: false },
      apiKeys: { ...state.apiKeys, [provider]: '' },
    }));
    return res.success;
  },
  refreshConfiguredProviders: async () => {
    const configured = await KeyVaultService.getConfiguredProviders();
    set({
      configuredProviders: configured,
      apiKeys: {
        anthropic: configured.anthropic ? '[CONFIGURED_IN_KEYCHAIN]' : '',
        openai: configured.openai ? '[CONFIGURED_IN_KEYCHAIN]' : '',
        gemini: configured.gemini ? '[CONFIGURED_IN_KEYCHAIN]' : '',
        openrouter: configured.openrouter ? '[CONFIGURED_IN_KEYCHAIN]' : '',
      },
    });
  },

  // Backward compatibility aliases
  apiKeys: {
    anthropic: '',
    openai: '',
    gemini: '',
    openrouter: '',
  },
  setApiKey: (provider, key) => {
    get().saveApiKey(provider, key);
  },

  models: DEFAULT_MODELS,
  setModels: (models) => set({ models }),
  isFetchingModels: false,
  fetchModelsFromProviders: async () => {
    set({ isFetchingModels: true });
    try {
      const catalog = await ModelRegistryService.fetchOpenRouterModels();
      if (catalog && catalog.length > 0) {
        set({ models: catalog });
      }
    } catch {
      // Keep defaults
    } finally {
      set({ isFetchingModels: false });
    }
  },
}),
    {
      name: 'dual_ai_workspace_state_v1',
      partialize: (state) => ({
        splitRatio: state.splitRatio,
        activeProjectName: state.activeProjectName,
        activeProjectPath: state.activeProjectPath,
        coderProvider: state.coderProvider,
        coderModel: state.coderModel,
        coderSessions: state.coderSessions,
        activeCoderSessionId: state.activeCoderSessionId,
        coderMessages: state.coderMessages,
        researchProvider: state.researchProvider,
        researchModel: state.researchModel,
        researchSessions: state.researchSessions,
        activeResearchSessionId: state.activeResearchSessionId,
        researchMessages: state.researchMessages,
        sharedContext: state.sharedContext,
        workspaceMode: state.workspaceMode,
        isMockMode: state.isMockMode,
      }),
      onRehydrateStorage: () => (state) => {
        if (state) {
          if (state.workspaceMode === 'demo' || state.isMockMode) {
            state.workspaceMode = 'full_integration';
            state.isMockMode = false;
          }
          state.coderStatus = 'idle';
          state.coderIsStreaming = false;
          state.researchStatus = 'idle';
          state.researchIsStreaming = false;
        }
      },
    }
  )
);

// Initialize configured providers on startup
useWorkspaceStore.getState().refreshConfiguredProviders();
