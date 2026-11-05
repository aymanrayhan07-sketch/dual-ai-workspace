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
import { DesktopBridgeService } from '../services/desktopBridgeService';

export interface EditorFile {
  path: string;
  name: string;
  content: string;
  isDirty: boolean;
}

export type CoderViewMode = 'chat' | 'files' | 'editor' | 'terminal' | 'preview';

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
  projectObjective: 'Develop standalone dual AI desktop workspace with Coding Agent and Research Assistant connected via Shared Context',
  techStack: ['React 18', 'TypeScript', 'Tailwind CSS', 'Electron', 'Zustand', 'Vite', 'PrismJS'],
  userOriginalRequests: [
    {
      id: 'req-orig-1',
      request: 'Build a standalone desktop application combining an autonomous Coding Agent and an AI Research Assistant with Shared Project Context',
      timestamp: Date.now() - 7200000,
      status: 'partially_fulfilled',
    },
  ],
  requirements: [
    { id: 'req-1', description: 'Dual panel split-screen desktop UI with 50/50 resizable divider', status: 'completed' },
    { id: 'req-2', description: 'Independent input boxes, send buttons, and model selectors', status: 'completed' },
    { id: 'req-3', description: 'Shared structured context manager with 4-state distinction', status: 'completed' },
    { id: 'req-4', description: 'Real coding agent with filesystem & terminal tools', status: 'completed' },
    { id: 'req-5', description: 'Code editor, project explorer, terminal, and web preview tools', status: 'completed' },
    { id: 'req-6', description: 'Cloud conversation persistence with PostgreSQL/Supabase', status: 'completed' },
  ],
  filesTouched: [
    { path: 'package.json', changeType: 'modified', timestamp: Date.now() - 3600000, summary: 'Configured dependencies and desktop tooling' },
    { path: 'src/App.tsx', changeType: 'modified', timestamp: Date.now() - 1800000, summary: 'Dual AI Workspace split-screen layout' },
    { path: 'src/services/sharedContextManager.ts', changeType: 'created', timestamp: Date.now() - 1200000, summary: '4-state context distinction manager' },
    { path: 'src/components/auth/AuthModal.tsx', changeType: 'created', timestamp: Date.now() - 600000, summary: 'Supabase authentication component' },
  ],
  featuresImplemented: [
    'Split-screen resizable layout engine with independent scrolling',
    'Independent Left (Coding Agent) and Right (Research Assistant) controls',
    'Integrated Project Explorer, Code Editor, Terminal, and Live Preview',
    'Autonomous ReAct tool execution loop (read_file, write_to_file, replace_in_file, execute_command)',
    'Dynamic multi-provider model selector with tool-calling verification',
    'Shared project memory bridging both workflows with 1-click recommendation transfer',
  ],
  featuresPending: [
    'Deep local git branch visualization',
    'Multi-device cloud workspace synchronization',
  ],
  currentExecutionStatus: 'idle',
  lastActionSummary: 'Coding Agent implemented AuthModal.tsx and updated shared project context',
  errorsEncountered: [],
  unresolvedIssues: [],
  keyDecisions: [
    {
      decision: 'Dual Independent AI Runtimes with Shared Context',
      rationale: 'Allows using a specialized coding model on the left and a reasoning/research model on the right without cross-contamination',
      timestamp: Date.now() - 7200000,
    },
    {
      decision: 'Cline-compatible tool execution schemas',
      rationale: 'Battle-tested XML tags for safe file reading, targeted diff replacements, and terminal commands',
      timestamp: Date.now() - 3600000,
    },
  ],
  recommendationsFromResearch: [
    {
      id: 'rec-1',
      recommendation: 'Add client-side rate limiting and password strength indicator to AuthModal.tsx',
      rationale: 'Prevents brute force attempts and improves UX before production deployment.',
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
    content: 'Inspect the workspace and implement an authentication modal component with email login and OAuth providers in `src/components/auth/AuthModal.tsx`.',
    timestamp: Date.now() - 3600000,
    modelUsed: 'claude-3-5-sonnet-20241022',
    providerUsed: 'anthropic',
  },
  {
    id: 'coder-msg-2',
    sender: 'assistant',
    content: `I'll inspect the project structure and create the authentication modal component for Supabase.

<read_file>
<path>package.json</path>
</read_file>

Verified that \`@supabase/supabase-js\` and \`lucide-react\` are available. Now creating \`src/components/auth/AuthModal.tsx\`:

<write_to_file>
<path>src/components/auth/AuthModal.tsx</path>
<content>
// Supabase Authentication Modal
// Handles email passwordless sign-in, password auth, and GitHub/Google OAuth
</content>
</write_to_file>

Completed:
- Created \`src/components/auth/AuthModal.tsx\` with support for email login, password auth, and OAuth providers.
- Added input format validation and error messaging.
- Synchronized with the shared project memory so the Research Assistant can inspect the implementation.`,
    timestamp: Date.now() - 3500000,
    modelUsed: 'claude-3-5-sonnet-20241022',
    providerUsed: 'anthropic',
    toolCalls: [
      {
        id: 'tc-1',
        name: 'read_file',
        parameters: { path: 'package.json' },
        status: 'completed',
        requiresConfirmation: false,
        output: 'package.json verified.',
      },
      {
        id: 'tc-2',
        name: 'write_file',
        parameters: { path: 'src/components/auth/AuthModal.tsx' },
        status: 'completed',
        requiresConfirmation: true,
        output: 'File written successfully.',
      },
    ],
  },
];

const initialResearchMessages: ChatMessage[] = [
  {
    id: 'research-msg-1',
    sender: 'user',
    content: 'Analyze what the coding agent has created. What security and UX improvements should we make?',
    timestamp: Date.now() - 3400000,
    modelUsed: 'gpt-4o',
    providerUsed: 'openai',
  },
  {
    id: 'research-msg-2',
    sender: 'assistant',
    content: `I have examined the active project context and the coding agent's implementation of \`src/components/auth/AuthModal.tsx\`:

### Architecture & Security Analysis
1. **OAuth & Supabase Integration**:
   - The implementation correctly hooks into Supabase's \`signInWithOAuth\` and \`signInWithOtp\`.
   - The auth state listener is properly configured with an unsubscribe cleanup callback.

2. **Identified Areas for Improvement**:
   - **Rate Limiting**: There is currently no cooldown on repeated failed submit attempts. Adding a 30-second cooldown after 3 consecutive failures will safeguard against brute force.
   - **Password Strength**: A real-time password strength meter (entropy bar) would guide users to set stronger credentials.

[RECOMMENDATION: Add Auth Rate Limiting & Strength Indicator]
Update src/components/auth/AuthModal.tsx to add client-side submission throttling (30s cooldown after 3 failed attempts) and real-time password strength meter.
[/RECOMMENDATION]

You can review this recommendation and click **Review & Send to Coding Agent** below to transfer this task directly to the coding agent.`,
    timestamp: Date.now() - 3300000,
    modelUsed: 'gpt-4o',
    providerUsed: 'openai',
    recommendationPayload: {
      id: 'rec-1',
      title: 'Add Auth Rate Limiting & Strength Indicator',
      description: 'Update src/components/auth/AuthModal.tsx to add client-side submission throttling (30s cooldown after 3 failed attempts) and real-time password strength meter.',
      status: 'suggested',
    },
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

  // Coding Agent State
  coderProvider: 'anthropic',
  setCoderProvider: (provider) => set({ coderProvider: provider }),
  coderModel: 'claude-3-5-sonnet-20241022',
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
      title: 'Coding Session #1: Auth & Core Tools',
      panelType: 'coding_agent',
      createdAt: Date.now() - 3600000,
      updatedAt: Date.now(),
      messages: initialCoderMessages,
      modelUsed: 'claude-3-5-sonnet-20241022',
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
          content: 'Started new Coding Session. Ready to inspect, code, test, or execute commands.',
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
  coderViewMode: 'chat',
  setCoderViewMode: (mode) => set({ coderViewMode: mode }),

  // Code Editor State
  openFiles: [
    {
      path: 'src/App.tsx',
      name: 'App.tsx',
      content: '// Dual AI Workspace App Root\n// Side-by-side Coding Agent and Research Assistant\n',
      isDirty: false,
    },
  ],
  activeEditorPath: 'src/App.tsx',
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
  previewUrl: 'http://localhost:5173',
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
      title: 'Research Session #1: Architecture & Security',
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
          content: 'Started new Research Session. Ready to advise on architecture, research, or inspect the coding agent\'s work.',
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

  // Shared Project Context State
  sharedContext: initialContext,
  updateSharedContext: (partial) => {
    set((state) => {
      const nextContext = {
        ...state.sharedContext,
        ...partial,
        updatedAt: Date.now(),
      };
      return { sharedContext: nextContext };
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

  // BYOK Settings & Dynamic Models
  apiKeys: KeyVaultService.loadAllKeys(),
  setApiKey: (provider, key) => {
    KeyVaultService.saveKey(provider, key);
    set((state) => ({
      apiKeys: { ...state.apiKeys, [provider]: key },
    }));
  },
  models: DEFAULT_MODELS,
  setModels: (models) => set({ models }),
  isFetchingModels: false,
  fetchModelsFromProviders: async () => {
    set({ isFetchingModels: true });
    try {
      const openRouterKey = get().apiKeys.openrouter;
      const catalog = await ModelRegistryService.fetchOpenRouterModels(openRouterKey);
      if (catalog && catalog.length > 0) {
        set({ models: catalog });
      }
    } catch {
      // Keep defaults
    } finally {
      set({ isFetchingModels: false });
    }
  },
}));
