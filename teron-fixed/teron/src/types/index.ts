export type AIProviderId = 'gemini' | 'openai' | 'anthropic' | 'ollama';

export type FrameworkId = 'react-vite-tailwind' | 'nextjs' | 'vanilla-ts';

export interface ProjectFile {
  path: string;
  content: string;
  language: string;
  updatedAt: string;
}

export interface ProjectVersion {
  id: string;
  projectId: string;
  label: string;
  summary: string;
  snapshot: ProjectFile[];
  createdAt: string;
}

export interface ArchitecturalContext {
  framework: FrameworkId;
  dependencies: string[];
  conventions: string[];
  decisions: string[];
  updatedAt: string;
}

export interface ValidationIssue {
  id: string;
  source: 'static' | 'runtime';
  severity: 'error' | 'warning';
  filePath?: string;
  message: string;
  createdAt: string;
}

export interface FileOperation {
  action: 'create' | 'update' | 'delete';
  path: string;
  content?: string;
  reason?: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  plan?: string;
  operations?: FileOperation[];
  provider?: AIProviderId;
  model?: string;
  inputTokens?: number;
  outputTokens?: number;
  durationMs?: number;
  createdAt: string;
}

export interface DeploymentRecord {
  id: string;
  provider: 'vercel';
  url?: string;
  status: 'QUEUED' | 'BUILDING' | 'READY' | 'ERROR' | 'CANCELED';
  createdAt: string;
}

export interface Project {
  id: string;
  name: string;
  description: string;
  framework: FrameworkId;
  files: ProjectFile[];
  messages: ChatMessage[];
  versions: ProjectVersion[];
  context?: ArchitecturalContext;
  githubRepo?: string;
  deployments?: DeploymentRecord[];
  createdAt: string;
  updatedAt: string;
}

export interface ProviderConfig {
  id: AIProviderId;
  name: string;
  mode: 'byok' | 'local';
  apiKey: string;
  baseUrl: string;
  selectedModel: string;
  availableModels: string[];
  connected: boolean;
  lastChecked?: string;
  lastError?: string;
}

export interface UsageRecord {
  id: string;
  projectId: string;
  provider: AIProviderId;
  model: string;
  inputTokens: number;
  outputTokens: number;
  durationMs: number;
  status: 'success' | 'error';
  createdAt: string;
}

export interface UsageLimits {
  dailyRequestLimit: number;
  monthlyTokenLimit: number;
}
