import { 
  SharedProjectContext, 
  AgentEvent, 
  AgentEventType, 
  FileTouched, 
  ProjectError, 
  BridgeDiagnosticsState 
} from '../types';

export class SharedContextEngine {
  /**
   * Sanitizes and redacts any API keys, access tokens, or sensitive credentials
   * so they are NEVER stored in the shared context or sent to the research LLM.
   */
  static redactSensitiveTokens(text: string): string {
    if (!text) return text;
    return text
      .replace(/sk-ant-[a-zA-Z0-9_\-]+/g, '[REDACTED_API_KEY]')
      .replace(/sk-proj-[a-zA-Z0-9_\-]+/g, '[REDACTED_API_KEY]')
      .replace(/sk-or-v1-[a-zA-Z0-9_\-]+/g, '[REDACTED_API_KEY]')
      .replace(/sk-[a-zA-Z0-9_\-]{15,}/g, '[REDACTED_API_KEY]')
      .replace(/AIza[0-9A-Za-z\-_]{35}/g, '[REDACTED_API_KEY]')
      .replace(/Bearer\s+[a-zA-Z0-9_\-\.]{15,}/gi, 'Bearer [REDACTED_TOKEN]');
  }

  private static sanitizeObjectData(data?: Record<string, any>): Record<string, any> | undefined {
    if (!data) return undefined;
    const sanitized: Record<string, any> = {};
    for (const [k, v] of Object.entries(data)) {
      if (typeof v === 'string') {
        sanitized[k] = this.redactSensitiveTokens(v);
      } else if (v && typeof v === 'object' && !Array.isArray(v)) {
        sanitized[k] = this.sanitizeObjectData(v);
      } else {
        sanitized[k] = v;
      }
    }
    return sanitized;
  }

  /**
   * Processes an agent event (from either real tool calls or mock simulation)
   * through the unified shared context pipeline.
   */
  static processEvent(
    currentContext: SharedProjectContext,
    currentDiagnostics: BridgeDiagnosticsState,
    eventInput: {
      type: AgentEventType;
      description: string;
      isMock: boolean;
      data?: Record<string, any>;
    }
  ): {
    updatedContext: SharedProjectContext;
    updatedDiagnostics: BridgeDiagnosticsState;
  } {
    const timestamp = Date.now();
    const eventId = `evt-${timestamp}-${Math.random().toString(36).substring(2, 7)}`;
    const safeDescription = this.redactSensitiveTokens(eventInput.description);
    const safeData = this.sanitizeObjectData(eventInput.data);
    
    const newEvent: AgentEvent = {
      id: eventId,
      type: eventInput.type,
      timestamp,
      description: safeDescription,
      isMock: eventInput.isMock,
      data: safeData,
    };

    let filesTouched = [...currentContext.filesTouched];
    let errorsEncountered = [...currentContext.errorsEncountered];
    let featuresImplemented = [...currentContext.featuresImplemented];
    let featuresPending = [...currentContext.featuresPending];
    let keyDecisions = [...currentContext.keyDecisions];
    let currentExecutionStatus = currentContext.currentExecutionStatus;
    let lastActionSummary = eventInput.description;

    switch (eventInput.type) {
      case 'task_started':
        currentExecutionStatus = 'planning';
        if (eventInput.data?.taskName && !featuresPending.includes(eventInput.data.taskName)) {
          featuresPending.push(eventInput.data.taskName);
        }
        break;

      case 'file_read':
        currentExecutionStatus = 'reading_files';
        break;

      case 'file_created':
      case 'file_modified':
      case 'file_deleted': {
        currentExecutionStatus = 'writing_code';
        const filePath = eventInput.data?.path || 'unknown/file';
        const changeType = 
          eventInput.type === 'file_created' ? 'created' :
          eventInput.type === 'file_modified' ? 'modified' : 'deleted';
        
        const existingIdx = filesTouched.findIndex((f) => f.path === filePath);
        const touchedEntry: FileTouched = {
          path: filePath,
          changeType,
          timestamp,
          summary: eventInput.data?.summary || eventInput.description,
          diffSnippet: eventInput.data?.diffSnippet || undefined,
        };

        if (existingIdx >= 0) {
          filesTouched[existingIdx] = touchedEntry;
        } else {
          filesTouched.push(touchedEntry);
        }
        break;
      }

      case 'command_executed':
        currentExecutionStatus = 'executing_command';
        break;

      case 'error_encountered': {
        currentExecutionStatus = 'debugging';
        const errMessage = eventInput.data?.message || eventInput.description;
        const errContext = eventInput.data?.context || 'Workspace runtime';
        
        errorsEncountered.push({
          id: `err-${timestamp}`,
          message: errMessage,
          context: errContext,
          resolved: false,
          timestamp,
        });
        break;
      }

      case 'error_resolved': {
        const errorId = eventInput.data?.errorId;
        const resolution = eventInput.data?.resolution || eventInput.description;
        
        errorsEncountered = errorsEncountered.map((err) => {
          if (!err.resolved && (!errorId || err.id === errorId || err.context === eventInput.data?.context)) {
            return {
              ...err,
              resolved: true,
              resolution,
              resolvedAt: timestamp,
            };
          }
          return err;
        });
        break;
      }

      case 'task_completed': {
        currentExecutionStatus = 'idle';
        const completedTask = eventInput.data?.taskName || eventInput.description;
        if (!featuresImplemented.includes(completedTask)) {
          featuresImplemented.push(completedTask);
        }
        featuresPending = featuresPending.filter((t) => t !== completedTask);
        break;
      }
    }

    if (eventInput.data?.decision && eventInput.data?.rationale) {
      keyDecisions.push({
        decision: eventInput.data.decision,
        rationale: eventInput.data.rationale,
        timestamp,
      });
    }

    const updatedContext: SharedProjectContext = {
      ...currentContext,
      filesTouched,
      errorsEncountered,
      featuresImplemented,
      featuresPending,
      keyDecisions,
      currentExecutionStatus,
      lastActionSummary,
      events: [...(currentContext.events || []), newEvent],
      updatedAt: timestamp,
    };

    const updatedDiagnostics: BridgeDiagnosticsState = {
      ...currentDiagnostics,
      eventCaptureStatus: 'active',
      eventsCapturedCount: (currentDiagnostics.eventsCapturedCount || 0) + 1,
      lastEventTimestamp: timestamp,
      contextGenerationStatus: 'generated',
      lastContextUpdateTimestamp: timestamp,
      filesIncludedCount: filesTouched.length,
    };

    return { updatedContext, updatedDiagnostics };
  }

  /**
   * Constructs the structured context payload transferred to the Research Assistant.
   */
  static constructContextPayload(context: SharedProjectContext, isMock: boolean): string {
    const unresErrors = context.errorsEncountered.filter((e) => !e.resolved);
    const resolvedErrors = context.errorsEncountered.filter((e) => e.resolved);

    const filesSummary = context.filesTouched.map((f) => {
      let line = `- [${f.changeType.toUpperCase()}] \`${f.path}\` (timestamp: ${new Date(f.timestamp).toLocaleTimeString()})`;
      if (f.summary) line += `\n  Summary: ${f.summary}`;
      if (f.diffSnippet) line += `\n  Changes:\n  \`\`\`\n  ${f.diffSnippet.trim()}\n  \`\`\``;
      return line;
    }).join('\n');

    const errorDetails = [
      ...unresErrors.map((e) => `- ❌ UNRESOLVED in [${e.context}]: "${e.message}" (Encountered: ${new Date(e.timestamp).toLocaleTimeString()})`),
      ...resolvedErrors.map((e) => `- ✅ RESOLVED in [${e.context}]: "${e.message}"\n  Resolution: ${e.resolution || 'Resolved by coding agent'} (Fixed: ${new Date(e.resolvedAt || e.timestamp).toLocaleTimeString()})`),
    ].join('\n') || '- No errors recorded.';

    const recentEvents = (context.events || []).slice(-10).map((evt) => {
      return `[${new Date(evt.timestamp).toLocaleTimeString()}] ${evt.type.toUpperCase()}: ${evt.description} (${evt.isMock ? 'SIMULATED' : 'LIVE'})`;
    }).join('\n');

    const rawPayload = `<shared_project_context version="2.0">
# DUAL AI SHARED CONTEXT BRIDGE PAYLOAD
Mode: ${isMock ? 'MOCK MODE (Simulated Sandbox)' : 'REAL MODE (Live Project Operations)'}
Timestamp: ${new Date().toISOString()}
Project: ${context.projectName}
Workspace Root: ${context.rootPath}
Tech Stack: ${context.techStack.join(', ')}

## CURRENT STATUS & OBJECTIVE
- Execution Status: ${context.currentExecutionStatus}
- Last Action: ${context.lastActionSummary}
- Objective: ${context.projectObjective}

## 1. FILES CREATED / MODIFIED / DELETED (${context.filesTouched.length} total)
${filesSummary || '- No files touched yet.'}

## 2. ERRORS ENCOUNTERED & RESOLUTIONS (${context.errorsEncountered.length} total)
${errorDetails}

## 3. FEATURES IMPLEMENTED
${context.featuresImplemented.map((f) => `- [COMPLETED] ${f}`).join('\n') || '- None recorded yet.'}

## 4. PENDING WORK & INCOMPLETE TASKS
${context.featuresPending.map((p) => `- [PENDING] ${p}`).join('\n') || '- None pending.'}

## 5. ARCHITECTURAL & TECHNICAL DECISIONS
${context.keyDecisions.map((d) => `- ${d.decision} (Rationale: ${d.rationale})`).join('\n') || '- None recorded.'}

## 6. RECENT AGENT EVENT STREAM (${(context.events || []).length} total events)
${recentEvents || '- No events recorded yet.'}
</shared_project_context>`;

    return this.redactSensitiveTokens(rawPayload);
  }

  /**
   * Calculates token estimate for diagnostic payload display
   */
  static estimateTokenCount(text: string): number {
    return Math.ceil(text.length / 4);
  }
}
