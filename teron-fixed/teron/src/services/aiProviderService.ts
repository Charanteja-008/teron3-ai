import {
  AIProviderId,
  ArchitecturalContext,
  FileOperation,
  ProjectFile,
  ProviderConfig,
  ValidationIssue,
} from '../types';

const STORAGE_KEY = 'teron_provider_configs_v1';

export const DEFAULT_PROVIDERS: Record<AIProviderId, ProviderConfig> = {
  gemini: {
    id: 'gemini',
    name: 'Google Gemini',
    mode: 'byok',
    apiKey: '',
    baseUrl: 'https://generativelanguage.googleapis.com/v1beta',
    selectedModel: 'gemini-2.5-flash',
    availableModels: ['gemini-2.5-flash', 'gemini-2.5-pro', 'gemini-2.0-flash'],
    connected: false,
  },
  openai: {
    id: 'openai',
    name: 'OpenAI',
    mode: 'byok',
    apiKey: '',
    baseUrl: 'https://api.openai.com/v1',
    selectedModel: 'gpt-4o-mini',
    availableModels: ['gpt-4o-mini', 'gpt-4o', 'o3-mini'],
    connected: false,
  },
  anthropic: {
    id: 'anthropic',
    name: 'Anthropic Claude',
    mode: 'byok',
    apiKey: '',
    baseUrl: 'https://api.anthropic.com/v1',
    selectedModel: 'claude-3-5-sonnet-latest',
    availableModels: ['claude-3-5-sonnet-latest', 'claude-3-5-haiku-latest'],
    connected: false,
  },
  ollama: {
    id: 'ollama',
    name: 'Ollama (Local AI)',
    mode: 'local',
    apiKey: '',
    baseUrl: 'http://localhost:11434',
    selectedModel: 'qwen2.5-coder:7b',
    availableModels: ['qwen2.5-coder:7b', 'llama3.2', 'deepseek-coder-v2'],
    connected: false,
  },
};

export function loadProviderConfigs(): Record<AIProviderId, ProviderConfig> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return structuredClone(DEFAULT_PROVIDERS);
    const parsed = JSON.parse(raw) as Partial<Record<AIProviderId, Partial<ProviderConfig>>>;
    const merged = structuredClone(DEFAULT_PROVIDERS);
    (Object.keys(merged) as AIProviderId[]).forEach((id) => {
      if (parsed[id]) {
        merged[id] = { ...merged[id], ...parsed[id] };
      }
    });
    return merged;
  } catch {
    return structuredClone(DEFAULT_PROVIDERS);
  }
}

export function saveProviderConfigs(configs: Record<AIProviderId, ProviderConfig>): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(configs));
}

export function isValidSafePath(filePath: string): boolean {
  if (!filePath || filePath.startsWith('/') || filePath.includes('..') || filePath.includes('\\')) {
    return false;
  }
  return /^[a-zA-Z0-9._\-/]+$/.test(filePath);
}

export async function testProviderConnection(
  config: ProviderConfig
): Promise<{ ok: boolean; message: string; models?: string[] }> {
  try {
    if (config.id === 'ollama') {
      const res = await fetch(`${config.baseUrl.replace(/\/$/, '')}/api/tags`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = (await res.json()) as { models?: { name: string }[] };
      const models = (data.models ?? []).map((m) => m.name);
      return {
        ok: true,
        message: models.length
          ? `Connected to Ollama (${models.length} local model${models.length === 1 ? '' : 's'} found)`
          : 'Connected to Ollama (no models pulled yet)',
        models: models.length ? models : config.availableModels,
      };
    }

    if (!config.apiKey.trim()) {
      return { ok: false, message: 'API key is required.' };
    }

    if (config.id === 'gemini') {
      const res = await fetch(
        `${config.baseUrl}/models?key=${encodeURIComponent(config.apiKey.trim())}`
      );
      if (!res.ok) throw new Error((await res.text()) || `HTTP ${res.status}`);
      return { ok: true, message: 'Gemini API key verified.' };
    }

    if (config.id === 'openai') {
      const res = await fetch(`${config.baseUrl}/models`, {
        headers: { Authorization: `Bearer ${config.apiKey.trim()}` },
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return { ok: true, message: 'OpenAI API key verified.' };
    }

    if (config.id === 'anthropic') {
      const res = await fetch(`${config.baseUrl}/messages`, {
        method: 'POST',
        headers: {
          'x-api-key': config.apiKey.trim(),
          'anthropic-version': '2023-06-01',
          'anthropic-dangerous-direct-browser-access': 'true',
          'content-type': 'application/json',
        },
        body: JSON.stringify({
          model: config.selectedModel,
          max_tokens: 1,
          messages: [{ role: 'user', content: 'hi' }],
        }),
      });
      if (!res.ok) throw new Error((await res.text()) || `HTTP ${res.status}`);
      return { ok: true, message: 'Anthropic API key verified.' };
    }

    return { ok: false, message: 'Unsupported provider.' };
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : 'Connection failed.',
    };
  }
}

export interface AIGenerationResult {
  reply: string;
  plan: string;
  decision?: string;
  operations: FileOperation[];
  inputTokens: number;
  outputTokens: number;
  durationMs: number;
}

function buildSystemPrompt(files: ProjectFile[], context?: ArchitecturalContext): string {
  const fileContext = files
    .map((f) => `--- FILE: ${f.path} ---\n${f.content}`)
    .join('\n\n');

  const memoryBlock = context
    ? `\nARCHITECTURAL MEMORY:\n- Framework: ${context.framework}\n- Dependencies: ${
        context.dependencies.join(', ') || 'none'
      }\n- Conventions: ${context.conventions.join('; ') || 'standard'}\n- Prior Decisions: ${
        context.decisions.join(' | ') || 'none'
      }\n`
    : '';

  return `You are Teron AI, an expert full-stack software engineer.
Inspect the project files and architectural memory carefully, then make incremental changes preserving unrelated functionality.
${memoryBlock}
CURRENT PROJECT FILES:
${fileContext}

RESPONSE FORMAT (valid JSON ONLY):
{
  "plan": "Concise 1-3 sentence implementation plan listing affected files",
  "decision": "Optional 1-sentence architectural decision to remember",
  "reply": "Clear explanation of what was built or modified",
  "operations": [
    {
      "action": "create" | "update" | "delete",
      "path": "relative/path/to/file.tsx",
      "content": "full file content for create or update",
      "reason": "short reason"
    }
  ]
}
Use relative paths only. Never include API keys or secrets in generated files.`;
}

function parseAIJsonResponse(rawText: string): {
  plan: string;
  decision?: string;
  reply: string;
  operations: FileOperation[];
} {
  const trimmed = rawText.trim();
  const jsonMatch = trimmed.match(/```json\s*([\s\S]*?)```/i) || trimmed.match(/(\{[\s\S]*\})/);
  const candidate = jsonMatch ? jsonMatch[1].trim() : trimmed;

  try {
    const parsed = JSON.parse(candidate) as {
      plan?: string;
      decision?: string;
      reply?: string;
      operations?: FileOperation[];
    };
    const safeOps = (parsed.operations ?? []).filter((op) => isValidSafePath(op.path));
    return {
      plan: parsed.plan ?? 'Applied requested changes.',
      decision: parsed.decision,
      reply: parsed.reply ?? 'Updated project files.',
      operations: safeOps,
    };
  } catch {
    return {
      plan: 'Conversational response',
      reply: rawText,
      operations: [],
    };
  }
}

export async function generateWithProvider(
  config: ProviderConfig,
  prompt: string,
  files: ProjectFile[],
  context?: ArchitecturalContext
): Promise<AIGenerationResult> {
  const start = performance.now();
  const systemPrompt = buildSystemPrompt(files, context);

  if (config.id !== 'ollama' && !config.apiKey.trim()) {
    throw new Error(`No API key configured for ${config.name}. Open AI Providers (BYOK) to add one.`);
  }

  let rawText = '';
  let inputTokens = 0;
  let outputTokens = 0;

  if (config.id === 'gemini') {
    const res = await fetch(
      `${config.baseUrl}/models/${encodeURIComponent(config.selectedModel)}:generateContent?key=${encodeURIComponent(config.apiKey.trim())}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemPrompt }] },
          contents: [{ role: 'user', parts: [{ text: prompt }] }],
          generationConfig: { responseMimeType: 'application/json' },
        }),
      }
    );
    if (!res.ok) throw new Error(await res.text());
    const data = await res.json();
    rawText = data.candidates?.[0]?.content?.parts?.[0]?.text ?? '';
    inputTokens = data.usageMetadata?.promptTokenCount ?? 0;
    outputTokens = data.usageMetadata?.candidatesTokenCount ?? 0;
  } else if (config.id === 'openai') {
    const res = await fetch(`${config.baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${config.apiKey.trim()}`,
      },
      body: JSON.stringify({
        model: config.selectedModel,
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: prompt },
        ],
      }),
    });
    if (!res.ok) throw new Error(await res.text());
    const data = await res.json();
    rawText = data.choices?.[0]?.message?.content ?? '';
    inputTokens = data.usage?.prompt_tokens ?? 0;
    outputTokens = data.usage?.completion_tokens ?? 0;
  } else if (config.id === 'anthropic') {
    const res = await fetch(`${config.baseUrl}/messages`, {
      method: 'POST',
      headers: {
        'x-api-key': config.apiKey.trim(),
        'anthropic-version': '2023-06-01',
        'anthropic-dangerous-direct-browser-access': 'true',
        'content-type': 'application/json',
      },
      body: JSON.stringify({
        model: config.selectedModel,
        max_tokens: 4096,
        system: systemPrompt,
        messages: [{ role: 'user', content: prompt }],
      }),
    });
    if (!res.ok) throw new Error(await res.text());
    const data = await res.json();
    rawText = data.content?.[0]?.text ?? '';
    inputTokens = data.usage?.input_tokens ?? 0;
    outputTokens = data.usage?.output_tokens ?? 0;
  } else if (config.id === 'ollama') {
    const res = await fetch(`${config.baseUrl.replace(/\/$/, '')}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: config.selectedModel,
        stream: false,
        format: 'json',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: prompt },
        ],
      }),
    });
    if (!res.ok) throw new Error(await res.text());
    const data = await res.json();
    rawText = data.message?.content ?? '';
    inputTokens = data.prompt_eval_count ?? 0;
    outputTokens = data.eval_count ?? 0;
  }

  const parsed = parseAIJsonResponse(rawText);
  return {
    ...parsed,
    inputTokens,
    outputTokens,
    durationMs: Math.round(performance.now() - start),
  };
}

export async function generateErrorFixWithProvider(
  config: ProviderConfig,
  issue: ValidationIssue,
  files: ProjectFile[],
  context?: ArchitecturalContext
): Promise<AIGenerationResult> {
  const fixPrompt = `Fix this ${issue.source} ${issue.severity}${
    issue.filePath ? ` in ${issue.filePath}` : ''
  }:\n\n${issue.message}\n\nProvide minimal incremental file updates to resolve the root cause.`;
  return generateWithProvider(config, fixPrompt, files, context);
}
