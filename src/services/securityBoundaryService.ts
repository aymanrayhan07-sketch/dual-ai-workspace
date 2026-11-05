/**
 * SecurityBoundaryService
 * Enforces strict filesystem boundaries, prevents path traversal attacks,
 * and sanitizes sensitive data.
 */
export class SecurityBoundaryService {
  /**
   * Verifies that targetPath is strictly inside rootPath.
   * Prevents path traversal vulnerabilities like "../../Windows" or "../secrets".
   */
  static validatePathInsideProject(relativePath: string, rootPath: string): {
    isValid: boolean;
    normalizedFullPath: string;
    error?: string;
  } {
    try {
      const cleanRoot = rootPath.replace(/[\/\\]+$/, '').toLowerCase();
      // Normalize relative path
      const cleanRel = relativePath.replace(/^[\/\\]+/, '');
      const combined = `${cleanRoot}\\${cleanRel}`.replace(/\//g, '\\');

      // Check for path traversal tokens
      if (cleanRel.includes('..') || cleanRel.startsWith('/') || cleanRel.startsWith('\\')) {
        return {
          isValid: false,
          normalizedFullPath: combined,
          error: `Path traversal detected. Target path "${relativePath}" must be contained within project root.`,
        };
      }

      // Verify prefix
      if (!combined.toLowerCase().startsWith(cleanRoot)) {
        return {
          isValid: false,
          normalizedFullPath: combined,
          error: `Security violation: Path "${relativePath}" escapes project root directory "${rootPath}".`,
        };
      }

      return {
        isValid: true,
        normalizedFullPath: combined,
      };
    } catch (err: any) {
      return {
        isValid: false,
        normalizedFullPath: '',
        error: `Invalid path: ${err.message}`,
      };
    }
  }

  /**
   * Masks sensitive API keys for display (e.g., sk-ant-••••••••1234)
   */
  static maskKey(key: string): string {
    if (!key || key.length < 8) return '••••••••';
    const start = key.slice(0, 7);
    const end = key.slice(-4);
    return `${start}••••••••${end}`;
  }

  /**
   * Scans terminal commands for critical hazards
   */
  static scanCommandHazard(command: string): {
    isHazard: boolean;
    reason?: string;
  } {
    const lower = command.toLowerCase().trim();
    const criticalPatterns = [
      { pattern: 'format c:', reason: 'Disk format command' },
      { pattern: 'del /f /s /q c:', reason: 'Recursive root deletion' },
      { pattern: 'rm -rf /', reason: 'Root directory deletion' },
      { pattern: ':(){ :|:& };:', reason: 'Fork bomb' },
      { pattern: 'dd if=/dev/', reason: 'Direct disk overwrite' },
      { pattern: 'mkfs.', reason: 'Filesystem format' },
    ];

    for (const item of criticalPatterns) {
      if (lower.includes(item.pattern)) {
        return { isHazard: true, reason: item.reason };
      }
    }

    return { isHazard: false };
  }
}
