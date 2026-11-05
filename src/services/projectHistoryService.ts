export interface RecentProject {
  name: string;
  path: string;
  lastOpened: number;
}

const STORAGE_KEY = 'dual_ai_recent_projects';

export class ProjectHistoryService {
  static getRecentProjects(): RecentProject[] {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const list: RecentProject[] = JSON.parse(raw);
        if (Array.isArray(list)) return list;
      }
    } catch (e) {
      console.warn('Failed to read recent projects:', e);
    }
    return [
      {
        name: 'dual-ai-workspace',
        path: 'C:\\Users\\DELL\\.gemini\\antigravity\\scratch\\dual-ai-workspace',
        lastOpened: Date.now(),
      },
    ];
  }

  static addRecentProject(name: string, path: string): RecentProject[] {
    try {
      const current = this.getRecentProjects().filter((p) => p.path.toLowerCase() !== path.toLowerCase());
      const updated: RecentProject[] = [
        { name, path, lastOpened: Date.now() },
        ...current,
      ].slice(0, 10); // Keep top 10

      localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
      return updated;
    } catch (e) {
      console.warn('Failed to save recent project:', e);
      return [];
    }
  }

  static removeRecentProject(path: string): RecentProject[] {
    try {
      const updated = this.getRecentProjects().filter((p) => p.path.toLowerCase() !== path.toLowerCase());
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
      return updated;
    } catch {
      return [];
    }
  }
}
