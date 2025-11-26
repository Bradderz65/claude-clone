export interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
}

export interface Chat {
  id: string;
  title: string;
  messages: Message[];
  createdAt: Date;
  updatedAt: Date;
}

export interface Project {
  id: string;
  name: string;
  description?: string;
  chatIds: string[];
  createdAt: Date;
}

export interface Artifact {
  id: string;
  title: string;
  type: 'code' | 'document' | 'image';
  content: string;
  language?: string;
  chatId: string;
  createdAt: Date;
}

export interface UserSettings {
  name: string;
  plan: 'free' | 'pro' | 'team';
  theme: 'dark' | 'light';
  model: string;
}
