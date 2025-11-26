import { Chat, Project, Artifact, UserSettings } from '@/types';

const STORAGE_KEYS = {
  CHATS: 'claude_chats',
  PROJECTS: 'claude_projects',
  ARTIFACTS: 'claude_artifacts',
  SETTINGS: 'claude_settings',
  CURRENT_CHAT: 'claude_current_chat',
};

// Helper to safely parse JSON with dates
function parseWithDates(json: string): any {
  return JSON.parse(json, (key, value) => {
    if (key === 'timestamp' || key === 'createdAt' || key === 'updatedAt') {
      return new Date(value);
    }
    return value;
  });
}

// Chats
export function getChats(): Chat[] {
  if (typeof window === 'undefined') return [];
  const stored = localStorage.getItem(STORAGE_KEYS.CHATS);
  if (!stored) return [];
  try {
    return parseWithDates(stored);
  } catch {
    return [];
  }
}

export function saveChats(chats: Chat[]): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(STORAGE_KEYS.CHATS, JSON.stringify(chats));
}

export function getChat(id: string): Chat | undefined {
  const chats = getChats();
  return chats.find(chat => chat.id === id);
}

export function saveChat(chat: Chat): void {
  const chats = getChats();
  const index = chats.findIndex(c => c.id === chat.id);
  if (index >= 0) {
    chats[index] = chat;
  } else {
    chats.unshift(chat);
  }
  saveChats(chats);
}

export function deleteChat(id: string): void {
  const chats = getChats().filter(chat => chat.id !== id);
  saveChats(chats);
}

// Projects
export function getProjects(): Project[] {
  if (typeof window === 'undefined') return [];
  const stored = localStorage.getItem(STORAGE_KEYS.PROJECTS);
  if (!stored) return [];
  try {
    return parseWithDates(stored);
  } catch {
    return [];
  }
}

export function saveProjects(projects: Project[]): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(STORAGE_KEYS.PROJECTS, JSON.stringify(projects));
}

export function saveProject(project: Project): void {
  const projects = getProjects();
  const index = projects.findIndex(p => p.id === project.id);
  if (index >= 0) {
    projects[index] = project;
  } else {
    projects.unshift(project);
  }
  saveProjects(projects);
}

export function deleteProject(id: string): void {
  const projects = getProjects().filter(project => project.id !== id);
  saveProjects(projects);
}

// Artifacts
export function getArtifacts(): Artifact[] {
  if (typeof window === 'undefined') return [];
  const stored = localStorage.getItem(STORAGE_KEYS.ARTIFACTS);
  if (!stored) return [];
  try {
    return parseWithDates(stored);
  } catch {
    return [];
  }
}

export function saveArtifacts(artifacts: Artifact[]): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(STORAGE_KEYS.ARTIFACTS, JSON.stringify(artifacts));
}

export function saveArtifact(artifact: Artifact): void {
  const artifacts = getArtifacts();
  const index = artifacts.findIndex(a => a.id === artifact.id);
  if (index >= 0) {
    artifacts[index] = artifact;
  } else {
    artifacts.unshift(artifact);
  }
  saveArtifacts(artifacts);
}

// Settings
export function getSettings(): UserSettings {
  if (typeof window === 'undefined') {
    return {
      name: 'User',
      plan: 'free',
      theme: 'dark',
      model: 'x-ai/grok-4.1-fast:free',
    };
  }
  const stored = localStorage.getItem(STORAGE_KEYS.SETTINGS);
  if (!stored) {
    return {
      name: 'Brad',
      plan: 'free',
      theme: 'dark',
      model: 'x-ai/grok-4.1-fast:free',
    };
  }
  try {
    return JSON.parse(stored);
  } catch {
    return {
      name: 'Brad',
      plan: 'free',
      theme: 'dark',
      model: 'x-ai/grok-4.1-fast:free',
    };
  }
}

export function saveSettings(settings: UserSettings): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(settings));
}

// Current chat ID
export function getCurrentChatId(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem(STORAGE_KEYS.CURRENT_CHAT);
}

export function setCurrentChatId(id: string | null): void {
  if (typeof window === 'undefined') return;
  if (id) {
    localStorage.setItem(STORAGE_KEYS.CURRENT_CHAT, id);
  } else {
    localStorage.removeItem(STORAGE_KEYS.CURRENT_CHAT);
  }
}
