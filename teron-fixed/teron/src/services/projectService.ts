import { supabase } from '../lib/supabase';
import {
  ChatMessage,
  FrameworkId,
  Project,
  ProjectFile,
  ProjectVersion,
  UsageRecord,
} from '../types';

const PROJECTS_KEY = 'teron_projects_v1';
const USAGE_KEY = 'teron_usage_v1';

export function inferLanguage(path: string): string {
  const ext = path.split('.').pop()?.toLowerCase();
  switch (ext) {
    case 'ts':
    case 'tsx':
      return 'typescript';
    case 'js':
    case 'jsx':
      return 'javascript';
    case 'html':
      return 'html';
    case 'css':
      return 'css';
    case 'json':
      return 'json';
    case 'sql':
      return 'sql';
    case 'md':
      return 'markdown';
    case 'py':
      return 'python';
    default:
      return 'plaintext';
  }
}

export function loadLocalProjects(): Project[] {
  try {
    const raw = localStorage.getItem(PROJECTS_KEY);
    return raw ? (JSON.parse(raw) as Project[]) : [];
  } catch {
    return [];
  }
}

export function saveLocalProjects(projects: Project[]): void {
  localStorage.setItem(PROJECTS_KEY, JSON.stringify(projects));
}

export function loadUsageRecords(): UsageRecord[] {
  try {
    const raw = localStorage.getItem(USAGE_KEY);
    return raw ? (JSON.parse(raw) as UsageRecord[]) : [];
  } catch {
    return [];
  }
}

export function recordUsage(entry: Omit<UsageRecord, 'id' | 'createdAt'>): UsageRecord {
  const full: UsageRecord = {
    ...entry,
    id: crypto.randomUUID(),
    createdAt: new Date().toISOString(),
  };
  const existing = loadUsageRecords();
  localStorage.setItem(USAGE_KEY, JSON.stringify([full, ...existing].slice(0, 200)));

  const client = supabase;
  if (client) {
    client.auth.getUser().then(({ data }) => {
      if (data.user) {
        client.from('usage_records').insert({
          user_id: data.user.id,
          project_id: entry.projectId,
          provider: entry.provider,
          model: entry.model,
          input_tokens: entry.inputTokens,
          output_tokens: entry.outputTokens,
          duration_ms: entry.durationMs,
          status: entry.status,
        });
      }
    });
  }

  return full;
}

export function createProjectObject(params: {
  name: string;
  description: string;
  framework: FrameworkId;
  initialFiles: Omit<ProjectFile, 'updatedAt'>[];
}): Project {
  const now = new Date().toISOString();
  const id = crypto.randomUUID();
  const files: ProjectFile[] = params.initialFiles.map((f) => ({
    ...f,
    updatedAt: now,
  }));

  const initialVersion: ProjectVersion = {
    id: crypto.randomUUID(),
    projectId: id,
    label: 'v1 — Initial scaffold',
    summary: `Created project with ${files.length} starter files`,
    snapshot: structuredClone(files),
    createdAt: now,
  };

  const welcomeMsg: ChatMessage = {
    id: crypto.randomUUID(),
    role: 'assistant',
    content: `Project "${params.name}" is ready. Describe any feature, UI section, or full-stack module you'd like to build next.`,
    createdAt: now,
  };

  return {
    id,
    name: params.name,
    description: params.description,
    framework: params.framework,
    files,
    messages: [welcomeMsg],
    versions: [initialVersion],
    createdAt: now,
    updatedAt: now,
  };
}
