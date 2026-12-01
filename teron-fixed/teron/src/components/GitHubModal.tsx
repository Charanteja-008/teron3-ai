import React, { useState } from 'react';
import { X, Github, Loader2, CheckCircle2, ExternalLink } from 'lucide-react';
import { Project } from '../types';
import {
  createGithubRepo,
  loadGithubToken,
  pushFilesToGithub,
  saveGithubToken,
  verifyGithubToken,
} from '../services/githubService';

interface GitHubModalProps {
  project: Project;
  onUpdateRepo: (repoFullName: string) => void;
  onClose: () => void;
}

export function GitHubModal({ project, onUpdateRepo, onClose }: GitHubModalProps) {
  const [token, setToken] = useState(() => loadGithubToken());
  const [repoName, setRepoName] = useState(
    project.githubRepo || project.name.toLowerCase().replace(/[^a-z0-9-]+/g, '-')
  );
  const [isPrivate, setIsPrivate] = useState(false);
  const [commitMessage, setCommitMessage] = useState('Sync project files from Teron');
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<{ ok: boolean; text: string; url?: string } | null>(null);

  const handleSaveAndPush = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token.trim()) return;
    setBusy(true);
    setStatus(null);
    saveGithubToken(token);

    try {
      const user = await verifyGithubToken(token.trim());
      let targetRepo = repoName.trim();
      if (!targetRepo.includes('/')) {
        const created = await createGithubRepo(
          token.trim(),
          targetRepo,
          project.description,
          isPrivate
        );
        targetRepo = created.full_name;
      }

      const result = await pushFilesToGithub({
        token: token.trim(),
        repoFullName: targetRepo,
        commitMessage,
        files: project.files,
      });

      onUpdateRepo(targetRepo);
      setStatus({
        ok: true,
        text: `Pushed ${result.pushedCount} files to ${targetRepo} as @${user.login}`,
        url: result.repoUrl,
      });
    } catch (err) {
      setStatus({
        ok: false,
        text: err instanceof Error ? err.message : 'GitHub sync failed.',
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
      <form
        onSubmit={handleSaveAndPush}
        className="w-full max-w-md rounded-xl border border-slate-200 dark:border-teron-border bg-white dark:bg-teron-panel p-6 space-y-4 shadow-2xl"
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Github className="w-5 h-5" />
            <h2 className="text-base font-semibold">Push to GitHub</h2>
          </div>
          <button type="button" onClick={onClose} className="p-1 rounded hover:bg-teron-surface">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div>
          <label className="block text-xs text-slate-500 mb-1">
            GitHub Personal Access Token (repo scope)
          </label>
          <input
            type="password"
            required
            value={token}
            onChange={(e) => setToken(e.target.value)}
            placeholder="ghp_..."
            className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-teron-border bg-slate-50 dark:bg-teron-bg font-mono"
          />
        </div>

        <div>
          <label className="block text-xs text-slate-500 mb-1">
            Repository (new name or owner/repo)
          </label>
          <input
            type="text"
            required
            value={repoName}
            onChange={(e) => setRepoName(e.target.value)}
            className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-teron-border bg-slate-50 dark:bg-teron-bg font-mono"
          />
        </div>

        <div>
          <label className="block text-xs text-slate-500 mb-1">Commit Message</label>
          <input
            type="text"
            value={commitMessage}
            onChange={(e) => setCommitMessage(e.target.value)}
            className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-teron-border bg-slate-50 dark:bg-teron-bg"
          />
        </div>

        <label className="flex items-center gap-2 text-xs text-slate-400">
          <input
            type="checkbox"
            checked={isPrivate}
            onChange={(e) => setIsPrivate(e.target.checked)}
          />
          Create as private repository (when creating new)
        </label>

        {status && (
          <div
            className={`p-3 rounded-lg text-xs space-y-1 ${
              status.ok
                ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                : 'bg-red-500/10 text-red-400 border border-red-500/20'
            }`}
          >
            <div className="flex items-center gap-1.5">
              {status.ok && <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />}
              <span>{status.text}</span>
            </div>
            {status.url && (
              <a
                href={status.url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 underline"
              >
                Open Repository <ExternalLink className="w-3 h-3" />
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
            Commit & Push
          </button>
        </div>
      </form>
    </div>
  );
}
