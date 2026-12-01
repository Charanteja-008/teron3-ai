import React, { useState } from 'react';
import { X, Rocket, Loader2, ExternalLink, CheckCircle2, AlertCircle } from 'lucide-react';
import { DeploymentRecord, Project } from '../types';
import {
  getVercelDeploymentStatus,
  loadVercelToken,
  saveVercelToken,
  triggerVercelDeployment,
  verifyVercelToken,
} from '../services/vercelService';

interface DeployModalProps {
  project: Project;
  onSaveDeployment: (record: DeploymentRecord) => void;
  onClose: () => void;
}

export function DeployModal({ project, onSaveDeployment, onClose }: DeployModalProps) {
  const [token, setToken] = useState(() => loadVercelToken());
  const [envText, setEnvText] = useState('');
  const [busy, setBusy] = useState(false);
  const [state, setState] = useState<{
    status: string;
    url?: string;
    error?: string;
  } | null>(null);

  const handleDeploy = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token.trim()) return;
    setBusy(true);
    setState({ status: 'Verifying Vercel account...' });
    saveVercelToken(token);

    try {
      await verifyVercelToken(token.trim());
      const envVars: Record<string, string> = {};
      envText.split('\n').forEach((line) => {
        const idx = line.indexOf('=');
        if (idx > 0) {
          envVars[line.slice(0, idx).trim()] = line.slice(idx + 1).trim();
        }
      });

      setState({ status: 'Uploading files to Vercel...' });
      const created = await triggerVercelDeployment({
        token: token.trim(),
        projectName: project.name,
        files: project.files,
        envVars,
      });

      let currentStatus = created.readyState;
      let liveUrl = created.url;
      setState({ status: `Deployment ${currentStatus}...` });

      for (let i = 0; i < 20 && currentStatus !== 'READY' && currentStatus !== 'ERROR'; i++) {
        await new Promise((r) => setTimeout(r, 3000));
        const poll = await getVercelDeploymentStatus(token.trim(), created.id);
        currentStatus = poll.readyState;
        liveUrl = poll.url || liveUrl;
        setState({ status: `Deployment ${currentStatus}...` });
      }

      const record: DeploymentRecord = {
        id: created.id,
        provider: 'vercel',
        url: currentStatus === 'READY' ? liveUrl : undefined,
        status: currentStatus,
        createdAt: new Date().toISOString(),
      };
      onSaveDeployment(record);

      if (currentStatus === 'READY') {
        setState({ status: 'READY', url: liveUrl });
      } else {
        setState({ status: currentStatus, error: `Deployment finished with status: ${currentStatus}` });
      }
    } catch (err) {
      setState({
        status: 'ERROR',
        error: err instanceof Error ? err.message : 'Deployment failed.',
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
      <form
        onSubmit={handleDeploy}
        className="w-full max-w-md rounded-xl border border-slate-200 dark:border-teron-border bg-white dark:bg-teron-panel p-6 space-y-4 shadow-2xl"
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Rocket className="w-5 h-5 text-teron-cyan" />
            <h2 className="text-base font-semibold">Deploy to Vercel</h2>
          </div>
          <button type="button" onClick={onClose} className="p-1 rounded hover:bg-teron-surface">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div>
          <label className="block text-xs text-slate-500 mb-1">Vercel API Token</label>
          <input
            type="password"
            required
            value={token}
            onChange={(e) => setToken(e.target.value)}
            placeholder="Enter Vercel token"
            className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-teron-border bg-slate-50 dark:bg-teron-bg font-mono"
          />
        </div>

        <div>
          <label className="block text-xs text-slate-500 mb-1">
            Environment Variables (optional, KEY=VALUE per line)
          </label>
          <textarea
            rows={3}
            value={envText}
            onChange={(e) => setEnvText(e.target.value)}
            placeholder="VITE_API_URL=https://api.example.com"
            className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-teron-border bg-slate-50 dark:bg-teron-bg font-mono"
          />
        </div>

        {state && (
          <div
            className={`p-3 rounded-lg text-xs space-y-1 ${
              state.error
                ? 'bg-red-500/10 text-red-400 border border-red-500/20'
                : state.status === 'READY'
                ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                : 'bg-indigo-500/10 text-indigo-300 border border-indigo-500/20'
            }`}
          >
            <div className="flex items-center gap-1.5">
              {state.status === 'READY' ? (
                <CheckCircle2 className="w-3.5 h-3.5" />
              ) : state.error ? (
                <AlertCircle className="w-3.5 h-3.5" />
              ) : (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              )}
              <span>{state.error || state.status}</span>
            </div>
            {state.url && state.status === 'READY' && (
              <a
                href={state.url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 underline"
              >
                {state.url} <ExternalLink className="w-3 h-3" />
              </a>
            )}
          </div>
        )}

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg text-xs hover:bg-teron-surface"
          >
            Close
          </button>
          <button
            type="submit"
            disabled={busy}
            className="px-4 py-2 rounded-lg bg-teron-accent hover:bg-indigo-500 text-white text-xs font-medium inline-flex items-center gap-1.5"
          >
            {busy && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            Trigger Deployment
          </button>
        </div>
      </form>
    </div>
  );
}
