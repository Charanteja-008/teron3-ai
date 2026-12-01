import { DeploymentRecord, ProjectFile } from '../types';

const VERCEL_TOKEN_KEY = 'teron_vercel_token_v1';

export function loadVercelToken(): string {
  return localStorage.getItem(VERCEL_TOKEN_KEY) ?? '';
}

export function saveVercelToken(token: string): void {
  if (token.trim()) localStorage.setItem(VERCEL_TOKEN_KEY, token.trim());
  else localStorage.removeItem(VERCEL_TOKEN_KEY);
}

export async function verifyVercelToken(token: string): Promise<{ username: string }> {
  const res = await fetch('https://api.vercel.com/v2/user', {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw new Error(`Vercel API (${res.status}): Invalid token`);
  const data = await res.json();
  return { username: data.user?.username || data.user?.email || 'verified' };
}

export async function triggerVercelDeployment(params: {
  token: string;
  projectName: string;
  files: ProjectFile[];
  envVars: Record<string, string>;
}): Promise<{ id: string; url: string; readyState: DeploymentRecord['status'] }> {
  const sanitizedName =
    params.projectName
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, '-')
      .replace(/^-|-$/g, '') || 'teron-app';

  const vercelFiles = params.files.map((f) => ({
    file: f.path,
    data: f.content,
  }));

  const res = await fetch('https://api.vercel.com/v13/deployments', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${params.token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      name: sanitizedName,
      files: vercelFiles,
      projectSettings: {
        framework: 'vite',
      },
      env: params.envVars,
    }),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Vercel deploy failed (${res.status}): ${text}`);
  }

  const data = await res.json();
  return {
    id: data.id,
    url: data.url ? `https://${data.url}` : '',
    readyState: data.readyState ?? 'QUEUED',
  };
}

export async function getVercelDeploymentStatus(
  token: string,
  deploymentId: string
): Promise<{ readyState: DeploymentRecord['status']; url: string }> {
  const res = await fetch(`https://api.vercel.com/v13/deployments/${deploymentId}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw new Error(`Failed to fetch deployment status (${res.status})`);
  const data = await res.json();
  return {
    readyState: data.readyState ?? 'BUILDING',
    url: data.url ? `https://${data.url}` : '',
  };
}
