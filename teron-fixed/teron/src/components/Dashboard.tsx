import React, { useMemo, useState } from 'react';
import {
  Plus,
  Search,
  Sparkles,
  Sun,
  Moon,
  KeyRound,
  FolderCode,
  Trash2,
  ArrowRight,
  Activity,
  UserCheck,
  LogOut,
} from 'lucide-react';
import { FrameworkId, Project, UsageRecord } from '../types';
import { STARTER_TEMPLATES, ProjectTemplate } from '../data/templates';

interface DashboardProps {
  projects: Project[];
  usageRecords: UsageRecord[];
  theme: 'dark' | 'light';
  userEmail: string | null;
  onToggleTheme: () => void;
  onOpenAuth: () => void;
  onSignOut: () => void;
  onOpenProviders: () => void;
  onOpenUsage: () => void;
  onCreateProject: (params: {
    name: string;
    description: string;
    framework: FrameworkId;
    template: ProjectTemplate;
  }) => void;
  onOpenProject: (id: string) => void;
  onDeleteProject: (id: string) => void;
}

export function Dashboard({
  projects,
  usageRecords,
  theme,
  userEmail,
  onToggleTheme,
  onOpenAuth,
  onSignOut,
  onOpenProviders,
  onOpenUsage,
  onCreateProject,
  onOpenProject,
  onDeleteProject,
}: DashboardProps) {
  const [search, setSearch] = useState('');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newName, setNewName] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newFramework, setNewFramework] = useState<FrameworkId>('react-vite-tailwind');
  const [selectedTemplateId, setSelectedTemplateId] = useState(STARTER_TEMPLATES[0].id);

  const filteredProjects = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return projects;
    return projects.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.framework.toLowerCase().includes(q)
    );
  }, [projects, search]);

  const totalTokens = useMemo(
    () => usageRecords.reduce((sum, r) => sum + r.inputTokens + r.outputTokens, 0),
    [usageRecords]
  );

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const template =
      STARTER_TEMPLATES.find((t) => t.id === selectedTemplateId) ?? STARTER_TEMPLATES[0];
    onCreateProject({
      name: newName.trim() || 'Untitled App',
      description: newDesc.trim() || 'Built with Teron AI',
      framework: newFramework,
      template,
    });
    setNewName('');
    setNewDesc('');
    setShowCreateModal(false);
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-teron-bg text-slate-900 dark:text-slate-100">
      <header className="sticky top-0 z-30 border-b border-slate-200 dark:border-teron-border bg-white/80 dark:bg-teron-panel/80 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-teron-accent flex items-center justify-center text-white font-bold text-sm">
              T
            </div>
            <div>
              <span className="font-semibold tracking-tight text-base">Teron</span>
              <span className="ml-2 text-[11px] px-2 py-0.5 rounded-full border border-slate-200 dark:border-teron-border text-slate-500 dark:text-slate-400">
                Workspace
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              onClick={onOpenUsage}
              className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-teron-border hover:bg-slate-100 dark:hover:bg-teron-surface text-xs text-slate-500 dark:text-slate-300"
            >
              <Activity className="w-3.5 h-3.5 text-teron-cyan" />
              <span>{usageRecords.length} AI runs</span>
              <span>·</span>
              <span>{totalTokens.toLocaleString()} tokens</span>
            </button>

            <button
              onClick={onOpenProviders}
              className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-teron-border hover:bg-slate-100 dark:hover:bg-teron-surface text-xs font-medium inline-flex items-center gap-1.5"
            >
              <KeyRound className="w-3.5 h-3.5 text-teron-accent" />
              AI Providers
            </button>

            <button
              onClick={onToggleTheme}
              title="Toggle theme"
              className="p-2 rounded-lg border border-slate-200 dark:border-teron-border hover:bg-slate-100 dark:hover:bg-teron-surface"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            {userEmail ? (
              <div className="flex items-center gap-2 pl-2 border-l border-slate-200 dark:border-teron-border">
                <span className="text-xs text-slate-500 hidden md:inline">{userEmail}</span>
                <button
                  onClick={onSignOut}
                  title="Sign out"
                  className="p-2 rounded-lg border border-slate-200 dark:border-teron-border hover:text-red-400"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <button
                onClick={onOpenAuth}
                className="px-3 py-1.5 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-medium inline-flex items-center gap-1.5"
              >
                <UserCheck className="w-3.5 h-3.5" />
                Sign In
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-10 space-y-10">
        <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
              Build full-stack apps with natural language
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
              Create a project from a template or start blank with your preferred AI model.
            </p>
          </div>
          <button
            onClick={() => setShowCreateModal(true)}
            className="px-4 py-2.5 rounded-lg bg-teron-accent hover:bg-indigo-500 text-white text-sm font-medium inline-flex items-center gap-2 self-start sm:self-auto"
          >
            <Plus className="w-4 h-4" />
            Create New Project
          </button>
        </section>

        <section>
          <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-4">
            Starter Templates
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {STARTER_TEMPLATES.map((tpl) => (
              <div
                key={tpl.id}
                className="rounded-xl border border-slate-200 dark:border-teron-border bg-white dark:bg-teron-panel p-5 flex flex-col justify-between hover:border-teron-accent/60 transition-colors"
              >
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs px-2 py-0.5 rounded-md bg-indigo-500/10 text-indigo-400 font-medium">
                      {tpl.tag}
                    </span>
                    <Sparkles className="w-4 h-4 text-slate-400" />
                  </div>
                  <h3 className="font-semibold text-base">{tpl.name}</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5 leading-relaxed">
                    {tpl.description}
                  </p>
                </div>
                <button
                  onClick={() =>
                    onCreateProject({
                      name: tpl.name,
                      description: tpl.description,
                      framework: tpl.framework,
                      template: tpl,
                    })
                  }
                  className="mt-4 w-full py-2 rounded-lg border border-slate-200 dark:border-teron-border hover:bg-slate-50 dark:hover:bg-teron-surface text-xs font-medium inline-flex items-center justify-center gap-1.5"
                >
                  Use Template <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </section>

        <section>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Your Projects ({projects.length})
            </h2>
            <div className="relative w-full sm:w-72">
              <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search projects..."
                className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-teron-border bg-white dark:bg-teron-panel focus:outline-none focus:border-teron-accent"
              />
            </div>
          </div>

          {filteredProjects.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 dark:border-teron-border p-12 text-center">
              <FolderCode className="w-8 h-8 text-slate-400 mx-auto mb-3" />
              <p className="text-sm font-medium">No projects found</p>
              <p className="text-xs text-slate-500 mt-1">
                Create a new project or pick a starter template above to launch the workspace.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredProjects.map((project) => (
                <div
                  key={project.id}
                  onClick={() => onOpenProject(project.id)}
                  className="group cursor-pointer rounded-xl border border-slate-200 dark:border-teron-border bg-white dark:bg-teron-panel p-5 hover:border-teron-accent transition-colors"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="font-semibold text-base group-hover:text-teron-accent transition-colors">
                        {project.name}
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 line-clamp-2">
                        {project.description}
                      </p>
                    </div>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onDeleteProject(project.id);
                      }}
                      title="Delete project"
                      className="p-1.5 rounded-lg text-slate-400 hover:text-red-400 hover:bg-slate-100 dark:hover:bg-teron-surface"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="mt-4 pt-3 border-t border-slate-100 dark:border-teron-border flex items-center justify-between text-[11px] text-slate-500">
                    <span className="font-mono">{project.framework}</span>
                    <span>
                      {project.files.length} files ·{' '}
                      {new Date(project.updatedAt).toLocaleDateString()}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>

      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
          <form
            onSubmit={handleCreateSubmit}
            className="w-full max-w-md rounded-xl border border-slate-200 dark:border-teron-border bg-white dark:bg-teron-panel p-6 space-y-4 shadow-2xl"
          >
            <h2 className="text-lg font-semibold">Create New Project</h2>
            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1">Project Name</label>
              <input
                type="text"
                required
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="e.g. Acme CRM"
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-teron-border bg-slate-50 dark:bg-teron-bg focus:outline-none focus:border-teron-accent"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1">Description</label>
              <textarea
                rows={2}
                value={newDesc}
                onChange={(e) => setNewDesc(e.target.value)}
                placeholder="What are you building?"
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-teron-border bg-slate-50 dark:bg-teron-bg focus:outline-none focus:border-teron-accent"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-500 mb-1">Framework</label>
                <select
                  value={newFramework}
                  onChange={(e) => setNewFramework(e.target.value as FrameworkId)}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-teron-border bg-slate-50 dark:bg-teron-bg"
                >
                  <option value="react-vite-tailwind">React + Vite + Tailwind</option>
                  <option value="nextjs">Next.js</option>
                  <option value="vanilla-ts">Vanilla TypeScript</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-500 mb-1">Template</label>
                <select
                  value={selectedTemplateId}
                  onChange={(e) => setSelectedTemplateId(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-teron-border bg-slate-50 dark:bg-teron-bg"
                >
                  {STARTER_TEMPLATES.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="px-4 py-2 rounded-lg text-sm hover:bg-slate-100 dark:hover:bg-teron-surface"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-teron-accent hover:bg-indigo-500 text-white text-sm font-medium"
              >
                Create Project
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
