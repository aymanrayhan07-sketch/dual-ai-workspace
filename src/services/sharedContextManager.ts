import { SharedProjectContext, FileTouched, ProjectRequirement } from '../types';

export class SharedContextManager {
  private static readonly STORAGE_KEY = 'dual_ai_shared_project_context';

  /**
   * Generates a token-efficient, dense Markdown context block for the Research Assistant.
   * Explicitly separates:
   * 1. What the user originally requested
   * 2. What the coding agent actually implemented
   * 3. What remains incomplete
   * 4. What the research assistant has recommended
   */
  static generatePromptContextForResearch(context: SharedProjectContext): string {
    const originalRequestsStr = context.userOriginalRequests.length > 0
      ? context.userOriginalRequests.map((r) => `- [${r.status.toUpperCase()}] "${r.request}"`).join('\n')
      : '- Initial workspace setup and split-screen interface.';

    const implementedStr = context.featuresImplemented.length > 0
      ? context.featuresImplemented.map((f) => `- [COMPLETED] ${f}`).join('\n')
      : '- None recorded yet.';

    const pendingStr = context.featuresPending.length > 0
      ? context.featuresPending.map((p) => `- [PENDING] ${p}`).join('\n')
      : '- No pending items registered.';

    const recsStr = context.recommendationsFromResearch.length > 0
      ? context.recommendationsFromResearch.map((r) => `- [${r.status.toUpperCase()}] ${r.recommendation} (Rationale: ${r.rationale})`).join('\n')
      : '- None yet.';

    const filesStr = context.filesTouched.slice(-8).map((f) =>
      `- \`${f.path}\` (${f.changeType}) ${f.summary ? '— ' + f.summary : ''}`
    ).join('\n');

    const unresErrors = context.errorsEncountered.filter((e) => !e.resolved);
    const resolvedErrors = context.errorsEncountered.filter((e) => e.resolved);

    const errorsStr = [
      ...unresErrors.map((e) => `- ❌ ACTIVE in [${e.context}]: ${e.message}`),
      ...resolvedErrors.map((e) => `- ✅ RESOLVED in [${e.context}]: ${e.message} (Resolution: ${e.resolution || 'Fixed by coding agent'})`),
    ].join('\n') || '- No errors recorded.';

    return `<shared_project_context>
# SHARED PROJECT CONTEXT (LIVE SNAPSHOT)
Project: ${context.projectName}
Workspace Root: ${context.rootPath}
Objective: ${context.projectObjective}
Tech Stack: ${context.techStack.join(', ')}
Coding Agent Status: ${context.currentExecutionStatus} (${context.lastActionSummary})

=== 1. USER'S ORIGINAL REQUESTS ===
${originalRequestsStr}

=== 2. ACTUAL IMPLEMENTATIONS BY CODING AGENT ===
${implementedStr}

=== 3. INCOMPLETE & PENDING WORK ===
${pendingStr}

=== 4. RESEARCH RECOMMENDATIONS & ADOPTION STATUS ===
${recsStr}

=== 5. RECENTLY CREATED / MODIFIED FILES ===
${filesStr || '- No file modifications recorded yet.'}

=== 6. KNOWN ERRORS / UNRESOLVED ISSUES ===
${errorsStr}
</shared_project_context>`;
  }

  /**
   * Exports full project context as a readable Markdown document
   */
  static exportContextAsMarkdown(context: SharedProjectContext): string {
    return `# Project Status Report: ${context.projectName}
Generated at: ${new Date().toLocaleString()}

## 1. Project Objective
${context.projectObjective}

- **Root Directory**: \`${context.rootPath}\`
- **Tech Stack**: ${context.techStack.join(', ')}
- **Agent Status**: \`${context.currentExecutionStatus}\`

## 2. User Requirements & Status
${context.requirements.map((r) => `- [${r.status === 'completed' ? 'x' : ' '}] ${r.description}`).join('\n')}

## 3. Features Implemented
${context.featuresImplemented.map((f) => `- ${f}`).join('\n')}

## 4. Pending / Incomplete Tasks
${context.featuresPending.map((p) => `- ${p}`).join('\n')}

## 5. Files Created or Modified (${context.filesTouched.length} total)
${context.filesTouched.map((f) => `- \`${f.path}\` (${f.changeType}) — ${f.summary || ''}`).join('\n')}

## 6. Errors Encountered & Resolutions (${context.errorsEncountered.length} total)
${context.errorsEncountered.map((e) => `- **[${e.resolved ? 'RESOLVED' : 'ACTIVE'}]** \`${e.message}\` in \`${e.context}\`${e.resolution ? '\n  Resolution: ' + e.resolution : ''}`).join('\n') || '- No errors recorded.'}

## 7. Key Architectural Decisions
${context.keyDecisions.map((d) => `### ${d.decision}\n**Rationale**: ${d.rationale}`).join('\n\n')}

## 8. Research Assistant Recommendations
${context.recommendationsFromResearch.map((r) => `- **[${r.status}]** ${r.recommendation}\n  *Rationale*: ${r.rationale}`).join('\n\n')}
`;
  }

  /**
   * Caches context in local storage
   */
  static saveContext(context: SharedProjectContext): void {
    try {
      localStorage.setItem(this.STORAGE_KEY, JSON.stringify(context));
    } catch (e) {
      console.warn('Failed to save shared context locally:', e);
    }
  }

  /**
   * Loads cached context or returns default
   */
  static loadContext(defaultContext: SharedProjectContext): SharedProjectContext {
    try {
      const raw = localStorage.getItem(this.STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.projectName) {
          return {
            ...defaultContext,
            ...parsed,
            userOriginalRequests: parsed.userOriginalRequests || defaultContext.userOriginalRequests,
          };
        }
      }
    } catch (e) {
      console.warn('Failed to load cached shared context:', e);
    }
    return defaultContext;
  }
}
