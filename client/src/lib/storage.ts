export interface ColorByNumberProject {
  id: string;
  name: string;
  imageData: string; // base64 encoded original image
  svgData: any; // SVG data structure
  coloredRegions: number[];
  settings: {
    colorCount: number;
    difficulty: number;
    revealMode: boolean;
  };
  progress: {
    completed: number;
    total: number;
  };
  createdAt: number;
  lastModified: number;
}

export class ProjectStorage {
  private static readonly STORAGE_KEY = 'colorByNumberProjects';
  private static readonly CURRENT_PROJECT_KEY = 'currentProject';

  static saveProject(project: ColorByNumberProject): void {
    try {
      const projects = this.getAllProjects();
      const existingIndex = projects.findIndex(p => p.id === project.id);
      
      project.lastModified = Date.now();
      
      if (existingIndex >= 0) {
        projects[existingIndex] = project;
      } else {
        projects.push(project);
      }
      
      localStorage.setItem(this.STORAGE_KEY, JSON.stringify(projects));
      localStorage.setItem(this.CURRENT_PROJECT_KEY, project.id);
    } catch (error) {
      console.error('Failed to save project:', error);
    }
  }

  static getProject(id: string): ColorByNumberProject | null {
    try {
      const projects = this.getAllProjects();
      return projects.find(p => p.id === id) || null;
    } catch (error) {
      console.error('Failed to get project:', error);
      return null;
    }
  }

  static getAllProjects(): ColorByNumberProject[] {
    try {
      const stored = localStorage.getItem(this.STORAGE_KEY);
      return stored ? JSON.parse(stored) : [];
    } catch (error) {
      console.error('Failed to get all projects:', error);
      return [];
    }
  }

  static getCurrentProject(): ColorByNumberProject | null {
    try {
      const currentId = localStorage.getItem(this.CURRENT_PROJECT_KEY);
      return currentId ? this.getProject(currentId) : null;
    } catch (error) {
      console.error('Failed to get current project:', error);
      return null;
    }
  }

  static deleteProject(id: string): void {
    try {
      const projects = this.getAllProjects();
      const filtered = projects.filter(p => p.id !== id);
      localStorage.setItem(this.STORAGE_KEY, JSON.stringify(filtered));
      
      // Clear current project if it was deleted
      const currentId = localStorage.getItem(this.CURRENT_PROJECT_KEY);
      if (currentId === id) {
        localStorage.removeItem(this.CURRENT_PROJECT_KEY);
      }
    } catch (error) {
      console.error('Failed to delete project:', error);
    }
  }

  static clearCurrentProject(): void {
    try {
      localStorage.removeItem(this.CURRENT_PROJECT_KEY);
    } catch (error) {
      console.error('Failed to clear current project:', error);
    }
  }

  static generateId(): string {
    return `project_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }
}
