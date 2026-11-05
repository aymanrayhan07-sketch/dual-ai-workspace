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
  projectName: 'BuildBridge AI Workspace Prototype',
  rootPath: 'C:\\Users\\DELL\\.gemini\\antigravity\\scratch\\dual-ai-workspace',
  projectObjective: 'Develop standalone dual AI desktop workspace with Antigravity Coding Agent and ChatGPT Research Assistant',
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
    sender: 'user',
    content: "give me the link to open the prototype",
    timestamp: Date.now() - 3600000,
    modelUsed: 'gemini-3.8-flash-high',
    providerUsed: 'gemini',
  },
  {
    id: 'coder-msg-2',
    sender: 'assistant',
    content: `Landing Page: http://localhost:3000
Projects Dashboard: http://localhost:3000/projects
Preloaded Demo Workspace ("Waiting Room App"): http://localhost:3000/projects/11111111-1111-1111-1111-111111111111
Login / Quick Demo Sign-in: http://localhost:3000/login

💡 Quick Start Tips
1. To test immediately without typing credentials, visit http://localhost:3000/login and click "Continue as Demo User" (or use the preloaded workspace link above).
2. The 3-column workspace will display the Planner Chat on the left/middle, the Builder Agent Workspace on the right, and the Shared Project Memory bridging both workflows.`,
    timestamp: Date.now() - 3500000,
    modelUsed: 'gemini-3.8-flash-high',
    providerUsed: 'gemini',
  },
];

const initialResearchMessages: ChatMessage[] = [
  {
    id: 'research-msg-1',
    sender: 'assistant',
    content: `...team members, mentors, faculty, and CMR Uni throughout the SIH journey.

🚀 A great learning experience, from understanding the problem to building and deploying a working prototype.

#SmartIndiaHackathon #SIH2026 #CMRUniversity #ArtificialIntelligence #MachineLearning #AI #SoftwareDevelopment #Hackathon #StudentDeveloper #TechInnovation`,
    timestamp: Date.now() - 7200000,
    modelUsed: 'gpt-4o',
    providerUsed: 'openai',
  },
  {
    id: 'research-msg-2',
    sender: 'user',
    content: `Okay I am done with the editing of the description part and then I just want to change sorry add some you know slides we have already made a PPT for the presentation right so below that description I just want to add those lights and how can I do that I don't know how to operate LinkedIn bro this is my first time I didn't post anything till now so I have done with the description part I have edited everything and I have you no press in that post one so it's there in the draft I didn't post it till now but I have to do it but you know right I want to force slides also`,
    timestamp: Date.now() - 3600000,
    modelUsed: 'gpt-4o',
    providerUsed: 'openai',
  },
  {
    id: 'research-msg-3',
    sender: 'assistant',
    content: `Yes bro, I understand exactly what you mean. You have already written the LinkedIn description and saved it as a draft.

To add your PPT slides to the LinkedIn post:
1. Export your PowerPoint presentation as a **PDF document** (LinkedIn allows direct multi-page document carousel posts from PDF files).
2. In your LinkedIn draft, click on the **Document icon** ("Add a document") in the bottom media bar.
3. Upload your PDF file. LinkedIn will automatically generate a clean, interactive slide viewer.
4. Add a descriptive title for your document (e.g. "SIH 2026 Presentation Slides - BuildBridge Prototype").
5. Review the preview and click **Post**!`,
    timestamp: Date.now() - 3500000,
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

  activeProjectName: 'BuildBridge AI Workspace Prototype',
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

  // Antigravity Coding Agent Panel State
  coderProvider: 'gemini',
  setCoderProvider: (provider) => set({ coderProvider: provider }),
  coderModel: 'gemini-3.8-flash-high',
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
      title: 'BuildBridge Prototype Session',
      panelType: 'coding_agent',
      createdAt: Date.now() - 3600000,
      updatedAt: Date.now(),
      messages: initialCoderMessages,
      modelUsed: 'gemini-3.8-flash-high',
      providerUsed: 'gemini',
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
