import { ProjectFile } from '../types';

const GITHUB_TOKEN_KEY = 'teron_github_token_v1';

export function loadGithubToken(): string {
  return localStorage.getItem(GITHUB_TOKEN_KEY) ?? '';
}

export function saveGithubToken(token: string): void {
  if (token.trim()) localStorage.setItem(GITHUB_TOKEN_KEY, token.trim());
  else localStorage.removeItem(GITHUB_TOKEN_KEY);
}

async function ghFetch(path: string, token: string, init?: RequestInit) {
  const res = await fetch(`https://api.github.com${path}`, {
    ...init,
    headers: {
      Accept: 'application/vnd.github+json',
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
  });
  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`GitHub API (${res.status}): ${errText}`);
  }
  return res.json();
}

export async function verifyGithubToken(token: string): Promise<{ login: string; name: string }> {
  const user = await ghFetch('/user', token);
  return { login: user.login, name: user.name || user.login };
}

export async function createGithubRepo(
  token: string,
  name: string,
  description: string,
  isPrivate: boolean
): Promise<{ full_name: string; html_url: string }> {
  return ghFetch('/user/repos', token, {
    method: 'POST',
    body: JSON.stringify({
      name,
      description,
      private: isPrivate,
      auto_init: true,
    }),
  });
}

function toBase64Utf8(str: string): string {
  const bytes = new TextEncoder().encode(str);
  let binary = '';
  bytes.forEach((b) => {
    binary += String.fromCharCode(b);
  });
  return btoa(binary);
}

export async function pushFilesToGithub(params: {
  token: string;
  repoFullName: string;
  commitMessage: string;
  files: ProjectFile[];
}): Promise<{ pushedCount: number; repoUrl: string }> {
  const { token, repoFullName, commitMessage, files } = params;
  let pushedCount = 0;

  for (const file of files) {
    let existingSha: string | undefined;
    try {
      const existing = await ghFetch(
        `/repos/${repoFullName}/contents/${encodeURIComponent(file.path).replace(/%2F/g, '/')}`,
        token
      );
      existingSha = existing.sha;
    } catch {
      // File does not exist yet
    }

    await ghFetch(
      `/repos/${repoFullName}/contents/${encodeURIComponent(file.path).replace(/%2F/g, '/')}`,
      token,
      {
        method: 'PUT',
        body: JSON.stringify({
          message: commitMessage || `Update ${file.path} from Teron`,
          content: toBase64Utf8(file.content),
          ...(existingSha ? { sha: existingSha } : {}),
        }),
      }
    );
    pushedCount++;
  }

  return {
    pushedCount,
    repoUrl: `https://github.com/${repoFullName}`,
  };
}
