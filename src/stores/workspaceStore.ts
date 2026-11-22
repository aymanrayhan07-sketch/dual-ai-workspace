import { create } from 'zustand';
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
  events: [
    {
      id: 'init-evt-1',
      type: 'task_completed',
      timestamp: Date.now() - 600000,
      description: 'Completed: Initial baseline setup and AuthModal.tsx implementation',
      isMock: false,
    },
  ],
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

const initialDiagnostics: BridgeDiagnosticsState = {
  eventCaptureStatus: 'idle',
  eventsCapturedCount: 1,
  lastEventTimestamp: Date.now() - 600000,
  contextGenerationStatus: 'generated',
  lastContextUpdateTimestamp: Date.now() - 600000,
  contextTransferStatus: 'idle',
  filesIncludedCount: 4,
  researchResponseStatus: 'idle',
  lastPayloadTransferred: null,
  errors: [],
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
   - **Rate Limiting**: There is currently no cooldown on repeated failed submit attempts. Adding a 30-second cooldown after 3 consecutive failures will safeguard against brute force attacks.
   - **Password Strength**: A real-time password strength meter (entropy bar) would guide users to set stronger credentials.
   - **Form Accessibility**: Ensure ARIA attributes and focus traps are maintained inside modal viewports.

I can assist in formulating detailed implementation guidelines or drafting test fixtures whenever you are ready.`,
    timestamp: Date.now() - 3300000,
    modelUsed: 'gpt-4o',
    providerUsed: 'openai',
  },
];

const initialCoderSessions: ConversationSession[] = [
  {
    id: 'session-coder-1',
    title: 'Dual AI Workspace Architecture',
    panelType: 'coding_agent',
    createdAt: Date.now() - 600000, // 10m ago
    updatedAt: Date.now() - 600000,
    messages: initialCoderMessages,
    modelUsed: 'claude-3-5-sonnet-20241022',
    providerUsed: 'anthropic',
  },
  {
    id: 'session-coder-2',
    title: 'Ev Journey Planner And Chart',
    panelType: 'coding_agent',
    createdAt: Date.now() - 432000000, // 5d ago
    updatedAt: Date.now() - 432000000,
    messages: [
      { id: 'm-2', sender: 'assistant', content: 'EV routing algorithm and chart components configured.', timestamp: Date.now() - 432000000 }
    ],
    modelUsed: 'claude-3-5-sonnet-20241022',
    providerUsed: 'anthropic',
  },
  {
    id: 'session-coder-3',
    title: 'Run Java Code In VSCode',
    panelType: 'coding_agent',
    createdAt: Date.now() - 2073600000, // 24d ago
    updatedAt: Date.now() - 2073600000,
    messages: [
      { id: 'm-3', sender: 'assistant', content: 'Java runner configuration established.', timestamp: Date.now() - 2073600000 }
    ],
    modelUsed: 'claude-3-5-sonnet-20241022',
    providerUsed: 'anthropic',
  },
  {
    id: 'session-coder-4',
    title: 'Creating New VS Code Workspace',
    panelType: 'coding_agent',
    createdAt: Date.now() - 2073600000, // 24d ago
    updatedAt: Date.now() - 2073600000,
    messages: [
      { id: 'm-4', sender: 'assistant', content: 'Workspace files and extensions template initialized.', timestamp: Date.now() - 2073600000 }
    ],
    modelUsed: 'claude-3-5-sonnet-20241022',
    providerUsed: 'anthropic',
  },
  {
    id: 'session-coder-5',
    title: 'Sylva Living Green Hero',
    panelType: 'coding_agent',
    createdAt: Date.now() - 2419200000, // 28d ago
    updatedAt: Date.now() - 2419200000,
    messages: [
      { id: 'm-5', sender: 'assistant', content: 'Landing page hero section built with Tailwind.', timestamp: Date.now() - 2419200000 }
    ],
    modelUsed: 'claude-3-5-sonnet-20241022',
    providerUsed: 'anthropic',
  },
  {
    id: 'session-coder-6',
    title: 'BuildBridge AI Workspace Prototype',
    panelType: 'coding_agent',
    createdAt: Date.now() - 2505600000, // 29d ago
    updatedAt: Date.now() - 2505600000,
    messages: [
      { id: 'm-6', sender: 'assistant', content: 'Initial BuildBridge prototype setup.', timestamp: Date.now() - 2505600000 }
    ],
    modelUsed: 'claude-3-5-sonnet-20241022',
    providerUsed: 'anthropic',
  },
];

const initialResearchSessions: ConversationSession[] = [
  {
    id: 'session-res-1',
    title: 'LLM Vs AI Agent Study',
    panelType: 'research_assistant',
    createdAt: Date.now() - 300000, // 5m ago
    updatedAt: Date.now() - 300000,
    messages: initialResearchMessages,
    modelUsed: 'gpt-4o',
    providerUsed: 'openai',
  },
  {
    id: 'session-res-2',
    title: 'Climate Bootcamp Ideas',
    panelType: 'research_assistant',
    createdAt: Date.now() - 86400000, // 1d ago
    updatedAt: Date.now() - 86400000,
    messages: [{ id: 'rm-2', sender: 'assistant', content: 'Curriculum ideas for carbon tech and renewable energy modules.', timestamp: Date.now() - 86400000 }],
    modelUsed: 'gpt-4o',
    providerUsed: 'openai',
  },
  {
    id: 'session-res-3',
    title: 'EV Sales Bar Graph',
    panelType: 'research_assistant',
    createdAt: Date.now() - 259200000, // 3d ago
    updatedAt: Date.now() - 259200000,
    messages: [{ id: 'rm-3', sender: 'assistant', content: 'Comparative analysis of EV adoption curves and charting options.', timestamp: Date.now() - 259200000 }],
    modelUsed: 'gpt-4o',
    providerUsed: 'openai',
  },
  {
    id: 'session-res-4',
    title: 'Climate Tech Program Details',
    panelType: 'research_assistant',
    createdAt: Date.now() - 518400000, // 6d ago
    updatedAt: Date.now() - 518400000,
    messages: [{ id: 'rm-4', sender: 'assistant', content: 'Grant funding opportunities and research labs survey.', timestamp: Date.now() - 518400000 }],
    modelUsed: 'gpt-4o',
    providerUsed: 'openai',
  },
  {
    id: 'session-res-5',
    title: 'Java Presentation Script',
    panelType: 'research_assistant',
    createdAt: Date.now() - 1036800000, // 12d ago
    updatedAt: Date.now() - 1036800000,
    messages: [{ id: 'rm-5', sender: 'assistant', content: 'Slide deck speaking notes for Java virtual machine internals.', timestamp: Date.now() - 1036800000 }],
    modelUsed: 'gpt-4o',
    providerUsed: 'openai',
  },
  {
    id: 'session-res-6',
    title: 'Learn Data Structures Generics',
    panelType: 'research_assistant',
    createdAt: Date.now() - 1555200000, // 18d ago
    updatedAt: Date.now() - 1555200000,
    messages: [{ id: 'rm-6', sender: 'assistant', content: 'Generics type parameters, variance, and heap pollution explanation.', timestamp: Date.now() - 1555200000 }],
    modelUsed: 'gpt-4o',
    providerUsed: 'openai',
  },
  {
    id: 'session-res-7',
    title: 'VTU Modules 3 and 4 Topics',
    panelType: 'research_assistant',
    createdAt: Date.now() - 2160000000, // 25d ago
    updatedAt: Date.now() - 2160000000,
    messages: [{ id: 'rm-7', sender: 'assistant', content: 'Compiler design and lexical analysis study notes.', timestamp: Date.now() - 2160000000 }],
    modelUsed: 'gpt-4o',
    providerUsed: 'openai',
  },
  {
    id: 'session-res-8',
    title: 'Code overview summary',
    panelType: 'research_assistant',
    createdAt: Date.now() - 2592000000, // 1mo ago
    updatedAt: Date.now() - 2592000000,
    messages: [{ id: 'rm-8', sender: 'assistant', content: 'High-level architectural overview of repository dependencies.', timestamp: Date.now() - 2592000000 }],
    modelUsed: 'gpt-4o',
    providerUsed: 'openai',
  },
];

export const useWorkspaceStore = create<WorkspaceState>((set, get) => ({
  splitRatio: 50,
  setSplitRatio: (ratio) => set({ splitRatio: Math.min(80, Math.max(20, ratio)) }),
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
    set({
      sharedContext: {
        ...initialContext,
        events: [],
        errorsEncountered: [],
        featuresImplemented: [
          'Split-screen resizable layout engine with independent scrolling',
          'Independent Left (Coding Agent) and Right (Research Assistant) controls',
        ],
        featuresPending: [],
        filesTouched: [
          { path: 'package.json', changeType: 'modified', timestamp, summary: 'Clean baseline configuration' },
          { path: 'src/App.tsx', changeType: 'modified', timestamp, summary: 'Root application template' },
        ],
        lastActionSummary: 'Simulated session reset to clean baseline state',
        currentExecutionStatus: 'idle',
        updatedAt: timestamp,
      },
      diagnostics: {
        eventCaptureStatus: 'idle',
        eventsCapturedCount: 0,
        lastEventTimestamp: null,
        contextGenerationStatus: 'generated',
        lastContextUpdateTimestamp: timestamp,
        contextTransferStatus: 'idle',
        filesIncludedCount: 2,
        researchResponseStatus: 'idle',
        lastPayloadTransferred: null,
        errors: [],
      },
    });
  },

  // Operating Mode (Demo Mode / LLM Test Mode / Full Integration Mode) & Diagnostics State
  workspaceMode: 'demo',
  setWorkspaceMode: (mode) => set({
    workspaceMode: mode,
    isMockMode: mode === 'demo',
  }),
  isMockMode: true,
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
}));

// Initialize configured providers on startup
useWorkspaceStore.getState().refreshConfiguredProviders();
