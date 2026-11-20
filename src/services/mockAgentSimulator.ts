import { useWorkspaceStore } from '../stores/workspaceStore';
import { ToolCallItem } from '../types';

export interface SimulationProgress {
  currentStep: number;
  totalSteps: number;
  stepName: string;
  isComplete: boolean;
}

export class MockAgentSimulator {
  private static isRunning = false;

  /**
   * Helper to sleep between steps during full automation
   */
  private static sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  /**
   * Step 1: Start Task
   */
  static async step1_StartTask(): Promise<void> {
    const store = useWorkspaceStore.getState();

    // User prompt
    store.addCoderMessage({
      sender: 'user',
      content: 'Please create a Login component and integrate it into App.tsx. Ensure proper authentication state handling.',
      modelUsed: 'claude-3-5-sonnet-20241022',
      providerUsed: 'anthropic',
    });

    // Assistant planning message
    store.addCoderMessage({
      sender: 'assistant',
      content: `I'll inspect the project structure, build \`src/components/auth/Login.tsx\`, and integrate it into \`src/App.tsx\`.

Let's start by inspecting the project type definitions.`,
      modelUsed: 'claude-3-5-sonnet-20241022',
      providerUsed: 'anthropic',
    });

    store.recordAgentEvent({
      type: 'task_started',
      description: 'Started task: Create Login component and integrate into App.tsx',
      isMock: true,
      data: {
        taskName: 'Create Login component and integrate into App.tsx',
      },
    });
  }

  /**
   * Step 2: Read Files
   */
  static async step2_ReadFiles(): Promise<void> {
    const store = useWorkspaceStore.getState();

    const toolCall: ToolCallItem = {
      id: `tc-read-${Date.now()}`,
      name: 'read_file',
      parameters: { path: 'src/types/index.ts' },
      status: 'completed',
      requiresConfirmation: false,
      output: 'Inspected authentication types and interface definitions in src/types/index.ts.',
    };

    store.addCoderMessage({
      sender: 'assistant',
      content: `Inspecting authentication interface requirements in \`src/types/index.ts\`:

<read_file>
<path>src/types/index.ts</path>
</read_file>`,
      modelUsed: 'claude-3-5-sonnet-20241022',
      providerUsed: 'anthropic',
      toolCalls: [toolCall],
    });

    store.recordAgentEvent({
      type: 'file_read',
      description: 'Read file: src/types/index.ts',
      isMock: true,
      data: {
        path: 'src/types/index.ts',
      },
    });
  }

  /**
   * Step 3: Create Login Component
   */
  static async step3_CreateLoginComponent(): Promise<void> {
    const store = useWorkspaceStore.getState();

    const toolCall: ToolCallItem = {
      id: `tc-create-${Date.now()}`,
      name: 'write_file',
      parameters: { path: 'src/components/auth/Login.tsx' },
      status: 'completed',
      requiresConfirmation: false,
      output: 'File created: src/components/auth/Login.tsx (1482 bytes written)',
    };

    const loginCodeSnippet = `export const Login: React.FC = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const { login } = useAuth();
  
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await login(email, password);
  };
  return <form onSubmit={handleSubmit}>...</form>;
};`;

    store.addCoderMessage({
      sender: 'assistant',
      content: `Creating the standalone Login modal component with email & password form fields:

<write_to_file>
<path>src/components/auth/Login.tsx</path>
<content>
${loginCodeSnippet}
</content>
</write_to_file>`,
      modelUsed: 'claude-3-5-sonnet-20241022',
      providerUsed: 'anthropic',
      toolCalls: [toolCall],
    });

    store.recordAgentEvent({
      type: 'file_created',
      description: 'Created component: src/components/auth/Login.tsx',
      isMock: true,
      data: {
        path: 'src/components/auth/Login.tsx',
        summary: 'Created standalone Login component with form validation and submit handler',
        diffSnippet: loginCodeSnippet,
      },
    });
  }

  /**
   * Step 4: Update App Component
   */
  static async step4_UpdateApp(): Promise<void> {
    const store = useWorkspaceStore.getState();

    const toolCall: ToolCallItem = {
      id: `tc-update-app-${Date.now()}`,
      name: 'replace_in_file',
      parameters: { path: 'src/App.tsx' },
      status: 'completed',
      requiresConfirmation: false,
      output: 'Updated src/App.tsx: wired Login modal component into main view',
    };

    const diffSnippet = `+ import { Login } from './components/auth/Login';
+ const { isAuthenticated } = useAuth();
+ { !isAuthenticated && <Login /> }`;

    store.addCoderMessage({
      sender: 'assistant',
      content: `Integrating \`<Login />\` into \`src/App.tsx\`:

<replace_in_file>
<path>src/App.tsx</path>
<search>
  // Auth container placeholder
</search>
<replace>
  <Login onLoginSuccess={() => console.log('Authenticated')} />
</replace>
</replace_in_file>`,
      modelUsed: 'claude-3-5-sonnet-20241022',
      providerUsed: 'anthropic',
      toolCalls: [toolCall],
    });

    store.recordAgentEvent({
      type: 'file_modified',
      description: 'Modified file: src/App.tsx to wire Login modal',
      isMock: true,
      data: {
        path: 'src/App.tsx',
        summary: 'Wired Login component into root application tree',
        diffSnippet,
      },
    });
  }

  /**
   * Step 5: Run Command & Encounter Error
   */
  static async step5_RunCommandAndError(): Promise<void> {
    const store = useWorkspaceStore.getState();

    const toolCall: ToolCallItem = {
      id: `tc-cmd-${Date.now()}`,
      name: 'execute_command',
      parameters: { command: 'npm test src/components/auth/Login.test.tsx' },
      status: 'failed',
      requiresConfirmation: false,
      error: 'TS2304: Cannot find name \'useAuth\'. Did you forget to import the custom authentication hook?',
      output: 'Type check failed in src/App.tsx: line 14: Cannot find name \'useAuth\'.',
    };

    store.addCoderMessage({
      sender: 'assistant',
      content: `Running test command to verify TypeScript compilation:

<execute_command>
<command>npm test src/components/auth/Login.test.tsx</command>
</execute_command>

⚠️ **Error Encountered**: TypeScript compiler flagged an unresolved reference:
\`TS2304: Cannot find name 'useAuth'\` in \`src/App.tsx\`. Investigating missing import.`,
      modelUsed: 'claude-3-5-sonnet-20241022',
      providerUsed: 'anthropic',
      toolCalls: [toolCall],
    });

    // Record command event
    store.recordAgentEvent({
      type: 'command_executed',
      description: 'Ran command: npm test src/components/auth/Login.test.tsx',
      isMock: true,
      data: {
        command: 'npm test src/components/auth/Login.test.tsx',
        exitCode: 1,
      },
    });

    // Record error event
    store.recordAgentEvent({
      type: 'error_encountered',
      description: 'TS2304: Cannot find name \'useAuth\' in src/App.tsx',
      isMock: true,
      data: {
        message: 'TS2304: Cannot find name \'useAuth\'',
        context: 'src/App.tsx',
      },
    });
  }

  /**
   * Step 6: Fix Error
   */
  static async step6_ResolveError(): Promise<void> {
    const store = useWorkspaceStore.getState();

    const toolCall: ToolCallItem = {
      id: `tc-fix-${Date.now()}`,
      name: 'replace_in_file',
      parameters: { path: 'src/App.tsx' },
      status: 'completed',
      requiresConfirmation: false,
      output: 'Added import { useAuth } from \'./hooks/useAuth\' in src/App.tsx. Re-check: 0 errors.',
    };

    store.addCoderMessage({
      sender: 'assistant',
      content: `Resolving the missing import by adding the \`useAuth\` hook declaration to \`src/App.tsx\`:

<replace_in_file>
<path>src/App.tsx</path>
<search>
  import { Login } from './components/auth/Login';
</search>
<replace>
  import { Login } from './components/auth/Login';
  import { useAuth } from './hooks/useAuth';
</replace>
</replace_in_file>

✅ **Error Resolved**: Fixed \`TS2304: Cannot find name 'useAuth'\`. Compiler check passed with 0 errors.`,
      modelUsed: 'claude-3-5-sonnet-20241022',
      providerUsed: 'anthropic',
      toolCalls: [toolCall],
    });

    store.recordAgentEvent({
      type: 'error_resolved',
      description: 'Fixed TS2304: Imported useAuth from \'./hooks/useAuth\' in src/App.tsx',
      isMock: true,
      data: {
        context: 'src/App.tsx',
        resolution: 'Imported useAuth hook from \'./hooks/useAuth\' in src/App.tsx',
      },
    });

    // Also update modified status of App.tsx
    store.recordAgentEvent({
      type: 'file_modified',
      description: 'Patched import in src/App.tsx',
      isMock: true,
      data: {
        path: 'src/App.tsx',
        summary: 'Added useAuth hook import and verified compilation',
      },
    });
  }

  /**
   * Step 7: Complete Task
   */
  static async step7_CompleteTask(): Promise<void> {
    const store = useWorkspaceStore.getState();

    store.addCoderMessage({
      sender: 'assistant',
      content: `🎉 **Task Completed**:
- Created \`src/components/auth/Login.tsx\` with email/password validation.
- Updated \`src/App.tsx\` to embed the Login modal.
- Encountered and resolved \`TS2304: Cannot find name 'useAuth'\`.
- All TypeScript validations pass.
- Shared project context synchronized. Research Assistant can now analyze these changes.`,
      modelUsed: 'claude-3-5-sonnet-20241022',
      providerUsed: 'anthropic',
    });

    store.recordAgentEvent({
      type: 'task_completed',
      description: 'Completed: Create Login component and integrate into App.tsx',
      isMock: true,
      data: {
        taskName: 'Create Login component and integrate into App.tsx',
        decision: 'Standalone auth component with decoupled hook',
        rationale: 'Allows independent testing and keeps App.tsx lean',
      },
    });
  }

  /**
   * Step 8: Approve & Transfer Recommendation to Coding Agent
   * Demonstrates the two-way bridge where Research Assistant recommendations
   * are approved by the user and staged in the Coding Agent's queue.
   */
  static async step8_TransferRecommendationToCoder(): Promise<void> {
    const store = useWorkspaceStore.getState();
    const recId = `rec-sim-${Date.now()}`;
    const recTitle = 'Implement End-to-End Authentication Tests';
    const recDetails = 'Create automated integration tests in src/components/auth/Login.test.tsx to verify that Login component rendering, useAuth state transitions, and error recovery work reliably across builds.';

    // 1. Research assistant proposes recommendation in shared context
    store.updateSharedContext({
      recommendationsFromResearch: [
        ...store.sharedContext.recommendationsFromResearch,
        {
          id: recId,
          recommendation: recTitle,
          rationale: recDetails,
          status: 'approved_by_user',
          timestamp: Date.now(),
        },
      ],
    });

    // 2. Transfer to Coding Agent queue
    store.sendRecommendationToCoder(recId);

    store.recordAgentEvent({
      type: 'task_started',
      description: `Received approved recommendation: ${recTitle}`,
      isMock: true,
      data: {
        recommendationId: recId,
        title: recTitle,
        stagedPrompt: `[Actionable Recommendation]: ${recTitle}`,
      },
    });
  }

  /**
   * Runs the complete test scenario end-to-end with realistic delays
   */
  static async runFullScenario(
    onProgress?: (progress: SimulationProgress) => void
  ): Promise<void> {
    if (this.isRunning) return;
    this.isRunning = true;

    const steps = [
      { name: '1. Start Task: Create Login Component', fn: () => this.step1_StartTask() },
      { name: '2. Read Project Files (src/types/index.ts)', fn: () => this.step2_ReadFiles() },
      { name: '3. Create Component (src/components/auth/Login.tsx)', fn: () => this.step3_CreateLoginComponent() },
      { name: '4. Modify Existing File (src/App.tsx)', fn: () => this.step4_UpdateApp() },
      { name: '5. Run Test Command & Encounter TS2304 Error', fn: () => this.step5_RunCommandAndError() },
      { name: '6. Fix Error: Add useAuth Hook Import', fn: () => this.step6_ResolveError() },
      { name: '7. Complete Task & Sync Shared Context', fn: () => this.step7_CompleteTask() },
    ];

    try {
      // Ensure Mock Mode is enabled
      useWorkspaceStore.getState().setIsMockMode(true);

      for (let i = 0; i < steps.length; i++) {
        const step = steps[i];
        onProgress?.({
          currentStep: i + 1,
          totalSteps: steps.length,
          stepName: step.name,
          isComplete: false,
        });

        await step.fn();
        await this.sleep(600);
      }

      onProgress?.({
        currentStep: steps.length,
        totalSteps: steps.length,
        stepName: 'Simulation Complete! Ready for Research Assistant analysis.',
        isComplete: true,
      });
    } finally {
      this.isRunning = false;
    }
  }

  /**
   * Clears the simulated session and resets shared context to fresh initial state
   */
  static resetSession(): void {
    const store = useWorkspaceStore.getState();
    store.resetSharedSession();
  }
}
