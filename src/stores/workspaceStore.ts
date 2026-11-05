import { create } from 'zustand';
import { 
  AIProvider, 
  ChatMessage, 
  ExecutionStatus, 
  ModelOption, 
  SharedProjectContext, 
  ConversationSession 
} from '../types';
import { DEFAULT_MODELS } from '../constants/models';
import { ModelRegistryService } from '../services/modelRegistryService';
import { KeyVaultService } from '../services/keyVaultService';

interface WorkspaceState {
  // Layout State
  splitRatio: number;
  setSplitRatio: (ratio: number) => void;
  isSettingsOpen: boolean;
  setIsSettingsOpen: (open: boolean) => void;
  isContextInspectorOpen: boolean;
  setIsContextInspectorOpen: (open: boolean) => void;
  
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
  updateLastCoderMessage: (content: string, isStreaming?: boolean) => void;
  clearCoderMessages: () => void;
  coderStatus: ExecutionStatus;
  setCoderStatus: (status: ExecutionStatus) => void;
  coderIsStreaming: boolean;
  setCoderIsStreaming: (streaming: boolean) => void;
  coderSessions: ConversationSession[];
  activeCoderSessionId: string;
  switchCoderSession: (id: string) => void;
  createCoderSession: () => void;
  deleteCoderSession: (id: string) => void;

  // Research Assistant (Right Panel) State
  researchProvider: AIProvider;
  setResearchProvider: (provider: AIProvider) => void;
  researchModel: string;
  setResearchModel: (modelId: string) => void;
  researchInput: string;
  setResearchInput: (input: string) => void;
  researchMessages: ChatMessage[];
  addResearchMessage: (msg: Omit<ChatMessage, 'id' | 'timestamp'>) => void;
  updateLastResearchMessage: (content: string, isStreaming?: boolean) => void;
  clearResearchMessages: () => void;
  researchStatus: 'idle' | 'thinking';
  setResearchStatus: (status: 'idle' | 'thinking') => void;
  researchIsStreaming: boolean;
  setResearchIsStreaming: (streaming: boolean) => void;
  researchSessions: ConversationSession[];
  activeResearchSessionId: string;
  switchResearchSession: (id: string) => void;
  createResearchSession: () => void;
  deleteResearchSession: (id: string) => void;

  // Shared Project Context State
  sharedContext: SharedProjectContext;
  updateSharedContext: (partial: Partial<SharedProjectContext>) => void;
  sendRecommendationToCoder: (recommendationId: string) => void;

  // BYOK Settings & Dynamic Models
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
  rootPath: 'C:\\Users\\DELL\\.gemini\\antigravity\\scratch\\dual-ai-workspace',
  projectObjective: 'Develop standalone dual AI desktop workspace with coding agent and research assistant',
  techStack: ['React', 'TypeScript', 'Tailwind CSS', 'Electron', 'Zustand', 'Vite', 'PrismJS'],
  userOriginalRequests: [
    {
      id: 'req-orig-1',
      request: 'Build a standalone desktop application combining Coding Agent and Research Assistant with Shared Context',
      timestamp: Date.now() - 7200000,
      status: 'partially_fulfilled',
    },
  ],
  requirements: [
    { id: 'req-1', description: 'Dual panel split-screen desktop UI', status: 'completed' },
    { id: 'req-2', description: 'Independent input boxes and model selectors', status: 'completed' },
    { id: 'req-3', description: 'Shared structured context manager', status: 'completed' },
    { id: 'req-4', description: 'Dynamic model catalog & capability registry', status: 'completed' },
    { id: 'req-5', description: 'Real coding agent with filesystem & terminal tools', status: 'pending' },
    { id: 'req-6', description: 'Cloud conversation persistence with Supabase', status: 'pending' },
  ],
  filesTouched: [
    { path: 'package.json', changeType: 'modified', timestamp: Date.now() - 3600000, summary: 'Configured dependencies & PrismJS' },
    { path: 'src/App.tsx', changeType: 'created', timestamp: Date.now() - 1800000, summary: 'Split-screen workspace layout' },
    { path: 'src/services/modelRegistryService.ts', changeType: 'created', timestamp: Date.now() - 300000, summary: 'Dynamic model catalog engine' },
    { path: 'src/components/chat/MarkdownMessage.tsx', changeType: 'created', timestamp: Date.now() - 100000, summary: 'Syntax highlighted code renderer' },
  ],
  featuresImplemented: [
    'Split-screen resizable layout engine',
    'Independent Left (Coding Agent) and Right (Research Assistant) controls',
    'Dynamic multi-provider model selector with tool-calling verification',
    'Rich Markdown rendering with PrismJS syntax highlighting and 1-click copy',
    'Independent conversation history drawers for both panels',
    'Structured context schema definition with real-time inspection',
  ],
  featuresPending: [
    'Autonomous tool execution loop with real filesystem access',
    'Terminal runner with stdout/stderr chunk streaming',
    'PostgreSQL / Supabase cloud sync',
  ],
  currentExecutionStatus: 'idle',
  lastActionSummary: 'Phase 2: Independent chat panels, syntax highlighting, and dynamic model selectors established',
  errorsEncountered: [],
  unresolvedIssues: [],
  keyDecisions: [
    {
      decision: 'Clean-room Cline-compatible tool architecture',
      rationale: 'Avoids heavy VS Code extension mock overhead while keeping battle-tested tool schemas',
      timestamp: Date.now() - 7200000,
    },
    {
      decision: 'Dynamic OpenRouter catalog integration',
      rationale: 'Provides access to 200+ models with live context sizes and tool-calling capability detection',
      timestamp: Date.now() - 3600000,
    },
  ],
  recommendationsFromResearch: [
    {
      id: 'rec-1',
      recommendation: 'Add terminal stdout auto-scrolling with pause-on-wheel feature to prevent UI freeze during long npm builds',
      rationale: 'Ensures optimal responsiveness when large logs are streamed.',
      status: 'suggested',
      timestamp: Date.now() - 900000,
    },
  ],
  updatedAt: Date.now(),
};

const initialCoderMessages: ChatMessage[] = [
  {
    id: 'coder-msg-1',
    sender: 'assistant',
    content: "I am your Autonomous Coding Agent. I can read, write, and edit files, execute shell commands, debug build errors, and maintain structured project updates for your workspace.\n\n```bash\n# Example execution capability\ncd /d C:\\Users\\DELL\\.gemini\\antigravity\\scratch\\dual-ai-workspace\nnpm run build:vite\n```\n\nWhat coding task would you like me to tackle?",
    timestamp: Date.now() - 3600000,
    modelUsed: 'claude-3-7-sonnet-20250219',
    providerUsed: 'anthropic',
  },
];

const initialResearchMessages: ChatMessage[] = [
  {
    id: 'research-msg-1',
    sender: 'assistant',
    content: "I am your AI Research Assistant. I have live access to the shared project context, implementation status, and files modified by the Coding Agent.\n\nAsk me questions like:\n- **\"What did the coding agent just build?\"**\n- **\"Are there any security or performance risks with the current architecture?\"**\n- **\"What should we implement next?\"**\n\nYou can review any of my architectural recommendations and click **'Approve & Send to Coding Agent'** to seamlessly execute them.",
    timestamp: Date.now() - 3600000,
    modelUsed: 'gpt-4o',
    providerUsed: 'openai',
  },
];

const initialCoderSessionId = 'session-coder-init';
const initialResearchSessionId = 'session-research-init';

export const useWorkspaceStore = create<WorkspaceState>((set, get) => ({
  splitRatio: 50,
  setSplitRatio: (ratio) => set({ splitRatio: Math.min(80, Math.max(20, ratio)) }),
  isSettingsOpen: false,
  setIsSettingsOpen: (open) => set({ isSettingsOpen: open }),
  isContextInspectorOpen: false,
  setIsContextInspectorOpen: (open) => set({ isContextInspectorOpen: open }),

  activeProjectName: 'dual-ai-workspace',
  activeProjectPath: 'C:\\Users\\DELL\\.gemini\\antigravity\\scratch\\dual-ai-workspace',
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

  // Coder Panel State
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
      const updatedSessions = state.coderSessions.map((s) =>
        s.id === state.activeCoderSessionId
          ? { ...s, messages: updatedMessages, updatedAt: Date.now() }
          : s
      );
      return {
        coderMessages: updatedMessages,
        coderSessions: updatedSessions,
      };
    });
  },
  updateLastCoderMessage: (content, isStreaming = false) => {
    set((state) => {
      if (state.coderMessages.length === 0) return state;
      const msgs = [...state.coderMessages];
      const lastIndex = msgs.length - 1;
      msgs[lastIndex] = {
        ...msgs[lastIndex],
        content,
        isStreaming,
      };
      return { coderMessages: msgs };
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
  coderSessions: [
    {
      id: initialCoderSessionId,
      title: 'Initial Coding Workspace',
      panelType: 'coding_agent',
      createdAt: Date.now() - 3600000,
      updatedAt: Date.now(),
      messages: initialCoderMessages,
      modelUsed: 'claude-3-7-sonnet-20250219',
      providerUsed: 'anthropic',
    },
  ],
  activeCoderSessionId: initialCoderSessionId,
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
      messages: [
        {
          id: `msg-${Date.now()}`,
          sender: 'assistant',
          content: 'Started new Coding Session. Ready for your instructions.',
          timestamp: Date.now(),
          modelUsed: get().coderModel,
          providerUsed: get().coderProvider,
        },
      ],
      modelUsed: get().coderModel,
      providerUsed: get().coderProvider,
    };
    set((state) => ({
      coderSessions: [newSession, ...state.coderSessions],
      activeCoderSessionId: newId,
      coderMessages: newSession.messages,
    }));
  },
  deleteCoderSession: (id) => {
    set((state) => {
      const remaining = state.coderSessions.filter((s) => s.id !== id);
      if (remaining.length === 0) return state;
      const nextSession = remaining[0];
      return {
        coderSessions: remaining,
        activeCoderSessionId: nextSession.id,
        coderMessages: nextSession.messages,
      };
    });
  },

  // Research Panel State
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
      const updatedSessions = state.researchSessions.map((s) =>
        s.id === state.activeResearchSessionId
          ? { ...s, messages: updatedMessages, updatedAt: Date.now() }
          : s
      );
      return {
        researchMessages: updatedMessages,
        researchSessions: updatedSessions,
      };
    });
  },
  updateLastResearchMessage: (content, isStreaming = false) => {
    set((state) => {
      if (state.researchMessages.length === 0) return state;
      const msgs = [...state.researchMessages];
      const lastIndex = msgs.length - 1;
      msgs[lastIndex] = {
        ...msgs[lastIndex],
        content,
        isStreaming,
      };
      return { researchMessages: msgs };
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
  researchSessions: [
    {
      id: initialResearchSessionId,
      title: 'Initial Architecture Review',
      panelType: 'research_assistant',
      createdAt: Date.now() - 3600000,
      updatedAt: Date.now(),
      messages: initialResearchMessages,
      modelUsed: 'gpt-4o',
      providerUsed: 'openai',
    },
  ],
  activeResearchSessionId: initialResearchSessionId,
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
      messages: [
        {
          id: `msg-${Date.now()}`,
          sender: 'assistant',
          content: 'Started new Research Session. Ready to advise on architecture and analyze coding updates.',
          timestamp: Date.now(),
          modelUsed: get().researchModel,
          providerUsed: get().researchProvider,
        },
      ],
      modelUsed: get().researchModel,
      providerUsed: get().researchProvider,
    };
    set((state) => ({
      researchSessions: [newSession, ...state.researchSessions],
      activeResearchSessionId: newId,
      researchMessages: newSession.messages,
    }));
  },
  deleteResearchSession: (id) => {
    set((state) => {
      const remaining = state.researchSessions.filter((s) => s.id !== id);
      if (remaining.length === 0) return state;
      const nextSession = remaining[0];
      return {
        researchSessions: remaining,
        activeResearchSessionId: nextSession.id,
        researchMessages: nextSession.messages,
      };
    });
  },

  // Shared Context
  sharedContext: initialContext,
  updateSharedContext: (partial) => set((state) => ({
    sharedContext: {
      ...state.sharedContext,
      ...partial,
      updatedAt: Date.now(),
    },
  })),
  sendRecommendationToCoder: (recommendationId) => set((state) => {
    const rec = state.sharedContext.recommendationsFromResearch.find((r) => r.id === recommendationId);
    if (!rec) return state;

    const updatedRecs = state.sharedContext.recommendationsFromResearch.map((r) =>
      r.id === recommendationId ? { ...r, status: 'sent_to_coder' as const } : r
    );

    const coderInstruction = `[Actionable Recommendation from Research Assistant]\nRecommendation: ${rec.recommendation}\nRationale: ${rec.rationale}\n\nPlease implement this recommendation in the codebase.`;

    return {
      sharedContext: {
        ...state.sharedContext,
        recommendationsFromResearch: updatedRecs,
        updatedAt: Date.now(),
      },
      coderInput: coderInstruction,
    };
  }),

  // BYOK Settings & Models
  apiKeys: KeyVaultService.loadAllKeys(),
  setApiKey: (provider, key) => {
    KeyVaultService.saveKey(provider, key);
    set((state) => ({
      apiKeys: {
        ...state.apiKeys,
        [provider]: key,
      },
    }));
  },
  models: ModelRegistryService.getInitialModels(),
  setModels: (models) => {
    ModelRegistryService.saveModelsToCache(models);
    set({ models });
  },
  isFetchingModels: false,
  fetchModelsFromProviders: async () => {
    set({ isFetchingModels: true });
    try {
      const openRouterKey = get().apiKeys.openrouter;
      const dynamicOpenRouterModels = await ModelRegistryService.fetchOpenRouterModels(openRouterKey);

      if (dynamicOpenRouterModels.length > 0) {
        // Merge with existing non-openrouter models
        const currentNonOpenRouter = get().models.filter((m) => m.provider !== 'openrouter');
        const merged = [...currentNonOpenRouter, ...dynamicOpenRouterModels];
        get().setModels(merged);
      }
    } catch (e) {
      console.error('Failed to fetch dynamic models:', e);
    } finally {
      set({ isFetchingModels: false });
    }
  },
}));
