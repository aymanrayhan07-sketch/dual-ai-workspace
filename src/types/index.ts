export type AIProvider = 'openrouter' | 'anthropic' | 'openai' | 'gemini';

export type WorkspaceOperatingMode = 'demo' | 'llm_test' | 'full_integration';


export interface ModelOption {
  id: string;
  name: string;
  provider: AIProvider;
  contextWindow: number;
  maxOutputTokens?: number;
  supportsTools: boolean;
  supportsVision: boolean;
  supportsReasoning?: boolean;
  description?: string;
  isRecommendedForAgent?: boolean;
  isDynamic?: boolean;
  pricing?: {
    promptPerMillion: number;
    completionPerMillion: number;
  };
}

export type ExecutionStatus = 
  | 'idle' 
  | 'planning' 
  | 'reading_files' 
  | 'writing_code' 
  | 'executing_command' 
  | 'debugging' 
  | 'waiting_approval' 
  | 'error';

export interface ToolCallItem {
  id: string;
  name: 'read_file' | 'write_file' | 'replace_in_file' | 'execute_command' | 'list_directory';
  parameters: Record<string, any>;
  output?: string;
  error?: string;
  status: 'pending' | 'approved' | 'rejected' | 'running' | 'completed' | 'failed';
  requiresConfirmation: boolean;
}

export interface ChatMessage {
  id: string;
  sender: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: number;
  modelUsed?: string;
  providerUsed?: AIProvider;
  isStreaming?: boolean;
  isDeepThinking?: boolean;
  thoughtProcess?: string[];
  toolCalls?: ToolCallItem[];
  recommendationPayload?: {
    id: string;
    title: string;
    description: string;
    status: 'suggested' | 'approved' | 'sent_to_coder';
  };
}

export interface ConversationSession {
  id: string;
  title: string;
  panelType: 'coding_agent' | 'research_assistant';
  createdAt: number;
  updatedAt: number;
  messages: ChatMessage[];
  modelUsed: string;
  providerUsed: AIProvider;
  isArchived?: boolean;
}

export interface FileTouched {
  path: string;
  changeType: 'created' | 'modified' | 'deleted';
  timestamp: number;
  summary?: string;
  diffSnippet?: string;
}

export interface ProjectRequirement {
  id: string;
  description: string;
  status: 'pending' | 'in_progress' | 'completed';
}

export type AgentEventType =
  | 'task_started'
  | 'file_read'
  | 'file_created'
  | 'file_modified'
  | 'file_deleted'
  | 'command_executed'
  | 'error_encountered'
  | 'error_resolved'
  | 'task_completed';

export interface AgentEvent {
  id: string;
  type: AgentEventType;
  timestamp: number;
  description: string;
  isMock: boolean;
  data?: Record<string, any>;
}

export interface ProjectError {
  id: string;
  message: string;
  context: string;
  resolved: boolean;
  resolution?: string;
  timestamp: number;
  resolvedAt?: number;
}

export interface BridgeDiagnosticsState {
  eventCaptureStatus: 'active' | 'idle' | 'paused';
  eventsCapturedCount: number;
  lastEventTimestamp: number | null;
  contextGenerationStatus: 'generated' | 'pending' | 'outdated' | 'error';
  lastContextUpdateTimestamp: number | null;
  contextTransferStatus: 'idle' | 'transferring' | 'success' | 'failed';
  filesIncludedCount: number;
  researchResponseStatus: 'idle' | 'waiting' | 'streaming' | 'completed' | 'failed';
  lastPayloadTransferred: string | null;
  lastPayloadMetadata?: {
    tokenCountEstimate: number;
    filesCount: number;
    errorsCount: number;
    timestamp: number;
  };
  errors: {
    id: string;
    message: string;
    timestamp: number;
    stage: 'capture' | 'generation' | 'transfer' | 'response';
  }[];
}

export interface SharedProjectContext {
  projectId: string;
  projectName: string;
  rootPath: string;
  projectObjective: string;
  techStack: string[];
  userOriginalRequests: {
    id: string;
    request: string;
    timestamp: number;
    status: 'fulfilled' | 'partially_fulfilled' | 'pending';
  }[];
  requirements: ProjectRequirement[];
  filesTouched: FileTouched[];
  featuresImplemented: string[];
  featuresPending: string[];
  currentExecutionStatus: ExecutionStatus;
  lastActionSummary: string;
  errorsEncountered: ProjectError[];
  events: AgentEvent[];
  unresolvedIssues: string[];
  keyDecisions: {
    decision: string;
    rationale: string;
    timestamp: number;
  }[];
  recommendationsFromResearch: {
    id: string;
    recommendation: string;
    rationale: string;
    status: 'suggested' | 'approved_by_user' | 'sent_to_coder' | 'rejected';
    timestamp: number;
  }[];
  updatedAt: number;
}
