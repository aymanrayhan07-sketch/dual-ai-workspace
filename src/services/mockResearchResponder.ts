import { SharedProjectContext } from '../types';

export class MockResearchResponder {
  /**
   * Generates a realistic research assistant response in Mock Mode,
   * dynamically grounded in the actual SharedProjectContext.
   */
  static generateResponse(prompt: string, context: SharedProjectContext): string {
    const lowerPrompt = prompt.toLowerCase();
    const files = context.filesTouched;
    const errors = context.errorsEncountered;
    const resolvedErrors = errors.filter((e) => e.resolved);
    const unresErrors = errors.filter((e) => !e.resolved);

    // 1. Direct inquiry about modified files or fixed errors
    if (
      lowerPrompt.includes('what files') || 
      lowerPrompt.includes('files were modified') || 
      lowerPrompt.includes('error was fixed') ||
      lowerPrompt.includes('which error')
    ) {
      const filesList = files.length > 0
        ? files.map((f) => `- **\`${f.path}\`** (${f.changeType.toUpperCase()})${f.summary ? ': ' + f.summary : ''}`).join('\n')
        : '- No files modified yet.';

      const errorsList = errors.length > 0
        ? errors.map((e) => {
            if (e.resolved) {
              return `- **Fixed Error**: \`${e.message}\` in \`${e.context}\`\n  - **Resolution**: ${e.resolution || 'Resolved by coding agent'}`;
            }
            return `- **Active Error**: \`${e.message}\` in \`${e.context}\` (Unresolved)`;
          }).join('\n')
        : '- No errors were recorded during this session.';

      return `### Shared Context Analysis: Files & Errors

Based on the live shared project context received from the Coding Agent:

#### 📁 Files Touched (${files.length} total)
${filesList}

#### 🛠️ Errors & Resolutions (${errors.length} total)
${errorsList}

#### 📋 Execution Summary
- **Current Status**: \`${context.currentExecutionStatus}\`
- **Last Action**: ${context.lastActionSummary}
- **Completed Tasks**: ${context.featuresImplemented.slice(-3).join(', ') || 'None'}

The Coding Agent successfully addressed the type issues and updated the component tree. Would you like me to inspect code quality or security for the changes?`;
    }

    // 2. Comprehensive "Analyze Coding Agent" / Architectural Review
    if (
      lowerPrompt.includes('analyze') || 
      lowerPrompt.includes('coding agent') || 
      lowerPrompt.includes('shared context') ||
      lowerPrompt.includes('review')
    ) {
      const createdFiles = files.filter((f) => f.changeType === 'created');
      const modifiedFiles = files.filter((f) => f.changeType === 'modified');

      return `### Architectural Review: Coding Agent Progress

I have inspected the live shared project context for **${context.projectName}**:

#### 1. Implementation Overview
- **Completed Work**: ${context.featuresImplemented.slice(-3).join(', ') || 'Initial task in progress'}
- **Current Status**: \`${context.currentExecutionStatus}\` (${context.lastActionSummary})
- **Files Modified/Created**: ${files.length} files tracked across the bridge.

#### 2. Key Codebase Changes
${createdFiles.map((f) => `- **Created**: \`${f.path}\` — ${f.summary || 'New component'}`).join('\n') || '- No new files created.'}
${modifiedFiles.map((f) => `- **Modified**: \`${f.path}\` — ${f.summary || 'Updated integration'}`).join('\n') || '- No existing files modified.'}

#### 3. Error Handling & Stability Check
${resolvedErrors.length > 0 
  ? `The agent encountered and successfully resolved **${resolvedErrors.length} issue(s)**:\n` + 
    resolvedErrors.map((e) => `- **\`${e.message}\`** in \`${e.context}\` → *Resolved*: ${e.resolution || 'Fixed'}`).join('\n')
  : '- No runtime or compiler errors encountered during this phase.'}

${unresErrors.length > 0
  ? `⚠️ **Unresolved Issues**:\n` + unresErrors.map((e) => `- ${e.message} (${e.context})`).join('\n')
  : ''}

#### 4. Research Recommendations
1. **Security & Input Sanitization**: Ensure credential inputs are sanitized and protected against brute-force attacks.
2. **State Decoupling**: Maintain authentication token lifecycle independently from UI component rendering.
3. **Automated Testing**: Add end-to-end integration tests for authentication transitions.

[RECOMMENDATION: Implement End-to-End Authentication Tests]
Add automated integration tests in src/components/auth/Login.test.tsx to verify that Login component rendering, useAuth state transitions, and error recovery work reliably across builds.
[/RECOMMENDATION]`;
    }

    // 3. General Fallback with Context
    return `### Research Assistant (Scripted Demo Mode)

Received query: "${prompt}"

**Live Context Snapshot**:
- **Project**: \`${context.projectName}\` (${context.rootPath})
- **Tech Stack**: ${context.techStack.join(', ')}
- **Active Files**: ${files.map((f) => f.path).join(', ') || 'None'}
- **Errors Resolved**: ${resolvedErrors.length} of ${errors.length}

All agent events are properly synchronized across the shared bridge. How would you like to proceed with the architecture?`;
  }
}
