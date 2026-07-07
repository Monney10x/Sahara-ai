export interface Prompt {
  id: string;
  title: string;
  promptText: string;
  negativePrompt?: string;
  category: string;
  model: string;
  dimensions: string;
  sampler: string;
  steps: number;
  imageUrl: string;
  views: number;
  likes: number;
  copiedCount: number;
  isLive: boolean;
  tags: string[];
  author: string;
  createdAt: string;
}

export type ViewMode = 'gallery' | 'details' | 'admin' | 'admin-login';

export type AdminTab = 'dashboard' | 'analytics' | 'uploads' | 'prompts' | 'settings';
