import { DesktopBridgeService } from './desktopBridgeService';
import { SecurityBoundaryService } from './securityBoundaryService';
import { ToolCallItem } from '../types';

export interface PendingToolApproval {
  id: string;
  toolName: 'read_file' | 'write_file' | 'replace_in_file' | 'execute_command' | 'delete_file';
  parameters: Record<string, any>;
  reason: string;
  resolve: (approved: boolean) => void;
}

export class DualAgentRuntime {
  /**
   * System Prompt defining Cline-compatible tools and operational instructions
   */
  static getAgentSystemPrompt(params: {
    projectName: string;
    rootPath: string;
    techStack: string[];
  }): string {
    return `You are the Autonomous AI Coding Agent in Dual AI Workspace.
Workspace Project: ${params.projectName}
Root Path: ${params.rootPath}
Tech Stack: ${params.techStack.join(', ')}

You have direct access to project files and terminal execution on the user's machine.
You must use the following XML-style tool tags to perform actions:

1. READ FILE:
<read_file>
<path>relative/path/to/file.ext</path>
</read_file>

2. WRITE TO FILE (Create or overwrite):
<write_to_file>
<path>relative/path/to/file.ext</path>
<content>
file contents here
</content>
</write_to_file>

3. REPLACE IN FILE (Targeted diff edit):
<replace_in_file>
<path>relative/path/to/file.ext</path>
<search>
exact string to replace
</search>
<replace>
exact replacement string
</replace>
</replace_in_file>

4. DELETE FILE (Requires confirmation):
<delete_file>
<path>relative/path/to/file.ext</path>
</delete_file>

5. LIST FILES:
<list_files>
<path>relative/directory/path</path>
</list_files>

6. EXECUTE TERMINAL COMMAND:
<execute_command>
<command>npm test</command>
</execute_command>

RULES & WORKFLOW:
1. Always think step-by-step and inspect relevant project files before making changes.
2. When creating or updating files, use clean modular code.
3. Explain your changes clearly and verify build or syntax if appropriate.
4. Potentially destructive commands and file deletions will pause for user approval before execution.`;
  }

  /**
   * Conversational System Prompt for LLM Test & Code Advisory Mode
   * Provides programming guidance and answers questions without executing tools.
   */
  static getConversationalPrompt(params: {
    projectName: string;
    rootPath: string;
    techStack: string[];
  }): string {
    return `You are the Expert AI Coding Assistant in Dual AI Workspace (operating in LLM Test Mode).
Workspace Project: ${params.projectName}
Root Path: ${params.rootPath}
Tech Stack: ${params.techStack.join(', ')}

In this mode, you act as an interactive programming partner, architect, and reviewer:
1. Provide production-ready, clean, modular code snippets and solutions.
2. Explain complex code, debug logic issues, analyze design patterns, and answer programming questions.
3. Do NOT generate XML execution tool tags (<read_file>, <write_to_file>, <execute_command>). Provide code blocks and clear markdown explanations directly.
4. If you have a concrete recommendation for the project, specify it clearly in your response.`;
  }

  /**
   * Strips raw XML tool tags from chat text so conversational bubbles remain clean and human-readable,
   * while tool executions are rendered strictly in dedicated structured cards.
   */
  static stripToolCalls(text: string): string {
    if (!text) return '';
    return text
      .replace(/<read_file>[\s\S]*?<\/read_file>/g, '')
      .replace(/<write_to_file>[\s\S]*?<\/write_to_file>/g, '')
      .replace(/<replace_in_file>[\s\S]*?<\/replace_in_file>/g, '')
      .replace(/<delete_file>[\s\S]*?<\/delete_file>/g, '')
      .replace(/<list_files>[\s\S]*?<\/list_files>/g, '')
      .replace(/<execute_command>[\s\S]*?<\/execute_command>/g, '')
      .replace(/\n{3,}/g, '\n\n')
      .trim();
  }

  /**
   * Parses tool call blocks from the LLM output text
   */
  static parseToolCalls(text: string): {
    name: 'read_file' | 'write_file' | 'replace_in_file' | 'execute_command' | 'delete_file' | 'list_files';
    parameters: Record<string, any>;
    rawTag: string;
  }[] {
    const tools: any[] = [];

    // 1. read_file
    const readRegex = /<read_file>[\s\S]*?<path>([\s\S]*?)<\/path>[\s\S]*?<\/read_file>/g;
    let match;
    while ((match = readRegex.exec(text)) !== null) {
      tools.push({
        name: 'read_file',
        parameters: { path: match[1].trim() },
        rawTag: match[0],
      });
    }

    // 2. write_to_file
    const writeRegex = /<write_to_file>[\s\S]*?<path>([\s\S]*?)<\/path>[\s\S]*?<content>([\s\S]*?)<\/content>[\s\S]*?<\/write_to_file>/g;
    while ((match = writeRegex.exec(text)) !== null) {
      tools.push({
        name: 'write_file',
        parameters: { path: match[1].trim(), content: match[2].trim() },
        rawTag: match[0],
      });
    }

    // 3. replace_in_file
    const replaceRegex = /<replace_in_file>[\s\S]*?<path>([\s\S]*?)<\/path>[\s\S]*?<search>([\s\S]*?)<\/search>[\s\S]*?<replace>([\s\S]*?)<\/replace>[\s\S]*?<\/replace_in_file>/g;
    while ((match = replaceRegex.exec(text)) !== null) {
      tools.push({
        name: 'replace_in_file',
        parameters: {
          path: match[1].trim(),
          search: match[2],
          replace: match[3],
        },
        rawTag: match[0],
      });
    }

    // 4. delete_file
    const delRegex = /<delete_file>[\s\S]*?<path>([\s\S]*?)<\/path>[\s\S]*?<\/delete_file>/g;
    while ((match = delRegex.exec(text)) !== null) {
      tools.push({
        name: 'delete_file',
        parameters: { path: match[1].trim() },
        rawTag: match[0],
      });
    }

    // 5. list_files
    const listRegex = /<list_files>(?:[\s\S]*?<path>([\s\S]*?)<\/path>)?[\s\S]*?<\/list_files>/g;
    while ((match = listRegex.exec(text)) !== null) {
      tools.push({
        name: 'list_files',
        parameters: { path: match[1]?.trim() || '' },
        rawTag: match[0],
      });
    }

    // 6. execute_command
    const execRegex = /<execute_command>[\s\S]*?<command>([\s\S]*?)<\/command>[\s\S]*?<\/execute_command>/g;
    while ((match = execRegex.exec(text)) !== null) {
      tools.push({
        name: 'execute_command',
        parameters: { command: match[1].trim() },
        rawTag: match[0],
      });
    }

    return tools;
  }

  /**
   * Executes a parsed tool call against the local workspace
   */
  static async executeTool(
    tool: { name: string; parameters: Record<string, any> },
    rootPath: string,
    requestApproval: (tool: PendingToolApproval) => Promise<boolean>
  ): Promise<{ success: boolean; output: string; error?: string }> {
    const { name, parameters } = tool;

    // Security verification: Block path traversal and critical hazards
    if (parameters.path) {
      const pathCheck = SecurityBoundaryService.validatePathInsideProject(parameters.path, rootPath);
      if (!pathCheck.isValid) {
        return {
          success: false,
          output: '',
          error: pathCheck.error || 'Path boundary violation',
        };
      }
    }

    if (name === 'execute_command') {
      const hazardCheck = SecurityBoundaryService.scanCommandHazard(parameters.command || '');
      if (hazardCheck.isHazard) {
        return {
          success: false,
          output: '',
          error: `Execution blocked by Security Sandbox: ${hazardCheck.reason}`,
        };
      }
    }

    // Check destructive permission requirement
    const check = DesktopBridgeService.isDestructiveOperation(name, parameters);
    if (check.isDestructive) {
      const approved = await new Promise<boolean>((resolve) => {
        requestApproval({
          id: `approval-${Date.now()}`,
          toolName: name as any,
          parameters,
          reason: check.reason || 'Operation requires user permission',
          resolve,
        });
      });

      if (!approved) {
        return {
          success: false,
          output: '',
          error: 'User denied permission for this operation.',
        };
      }
    }

    // Resolve full path
    const getFullPath = (rel: string) => {
      const cleanRel = rel.replace(/^[\/\\]+/, '');
      return `${rootPath}\\${cleanRel}`.replace(/\//g, '\\');
    };

    switch (name) {
      case 'read_file': {
        const fullPath = getFullPath(parameters.path);
        const res = await DesktopBridgeService.readFile(fullPath);
        if (res.success) {
          return { success: true, output: res.content || '' };
        }
        return { success: false, output: '', error: res.error || 'Failed to read file' };
      }

      case 'write_file': {
        const fullPath = getFullPath(parameters.path);
        const res = await DesktopBridgeService.writeFile(fullPath, parameters.content || '');
        if (res.success) {
          return { success: true, output: `Successfully wrote ${parameters.content?.length || 0} bytes to ${parameters.path}` };
        }
        return { success: false, output: '', error: res.error || 'Failed to write file' };
      }

      case 'replace_in_file': {
        const fullPath = getFullPath(parameters.path);
        const res = await DesktopBridgeService.replaceInFile(fullPath, parameters.search, parameters.replace);
        if (res.success) {
          return { success: true, output: `Applied diff replacement to ${parameters.path}` };
        }
        return { success: false, output: '', error: res.error || 'Failed to apply replacement' };
      }

      case 'delete_file': {
        const fullPath = getFullPath(parameters.path);
        const res = await DesktopBridgeService.deleteFile(fullPath);
        if (res.success) {
          return { success: true, output: `Deleted file: ${parameters.path}` };
        }
        return { success: false, output: '', error: res.error || 'Failed to delete file' };
      }

      case 'list_files': {
        const fullPath = parameters.path ? getFullPath(parameters.path) : rootPath;
        const res = await DesktopBridgeService.listDirectory(fullPath);
        if (res.success) {
          const summary = JSON.stringify(res.tree, null, 2);
          return { success: true, output: summary };
        }
        return { success: false, output: '', error: res.error || 'Failed to list directory' };
      }

      case 'execute_command': {
        const res = await DesktopBridgeService.executeTerminal(parameters.command, rootPath);
        if (res.success) {
          return {
            success: true,
            output: res.stdout || 'Command completed with exit code 0',
          };
        }
        return {
          success: false,
          output: res.stdout,
          error: res.stderr || `Command exited with code ${res.exitCode}`,
        };
      }

      default:
        return { success: false, output: '', error: `Unknown tool: ${name}` };
    }
  }
}
