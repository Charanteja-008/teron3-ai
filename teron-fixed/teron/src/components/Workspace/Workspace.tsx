import { useCallback, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Download,
  KeyRound,
  PanelLeftClose,
  PanelLeftOpen,
  PanelRightClose,
  PanelRightOpen,
  Sun,
  Moon,
  Save,
  Github,
  Rocket,
} from 'lucide-react';
import {
  AIProviderId,
  ChatMessage,
  DeploymentRecord,
  Project,
  ProjectVersion,
  ProviderConfig,
  ValidationIssue,
} from '../../types';
import { FileExplorer } from './FileExplorer';
import { CodePreviewPanel } from './CodePreviewPanel';
import { AiAssistantPanel } from './AiAssistantPanel';
import {
  generateErrorFixWithProvider,
  generateWithProvider,
} from '../../services/aiProviderService';
import { inferLanguage, recordUsage } from '../../services/projectService';
import { exportProjectAsZip } from '../../services/exportService';
import { validateProjectFiles } from '../../services/validationService';
import {
  appendArchitecturalDecision,
  extractArchitecturalContext,
} from '../../services/projectContextService';
import { GitHubModal } from '../GitHubModal';
import { DeployModal } from '../DeployModal';

interface WorkspaceProps {
  project: Project;
  providers: Record<AIProviderId, ProviderConfig>;
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
  onBack: () => void;
  onUpdateProject: (updated: Project) => void;
  onOpenProviders: () => void;
  onSelectModel: (providerId: AIProviderId, model: string) => void;
}

export function Workspace({
  project,
  providers,
  theme,
  onToggleTheme,
  onBack,
  onUpdateProject,
  onOpenProviders,
  onSelectModel,
}: WorkspaceProps) {
  const [openTabs, setOpenTabs] = useState<string[]>(() =>
    project.files[0] ? [project.files[0].path] : []
  );
  const [activeFilePath, setActiveFilePath] = useState<string | null>(
    project.files[0]?.path ?? null
  );
  const [unsavedPaths, setUnsavedPaths] = useState<Set<string>>(new Set());
  const [showLeft, setShowLeft] = useState(true);
  const [showRight, setShowRight] = useState(true);
  const [selectedProviderId, setSelectedProviderId] = useState<AIProviderId>('gemini');
  const [isGenerating, setIsGenerating] = useState(false);
  const [fixingIssueId, setFixingIssueId] = useState<string | null>(null);
  const [aiError, setAiError] = useState<string | null>(null);
  const [runtimeIssues, setRuntimeIssues] = useState<ValidationIssue[]>([]);
  const [showGitHub, setShowGitHub] = useState(false);
  const [showDeploy, setShowDeploy] = useState(false);

  const staticIssues = useMemo(() => validateProjectFiles(project.files), [project.files]);
  const allIssues = useMemo(() => [...staticIssues, ...runtimeIssues], [staticIssues, runtimeIssues]);

  const handleRuntimeError = useCallback((message: string) => {
    setRuntimeIssues((prev) => {
      if (prev.some((i) => i.message === message)) return prev;
      return [
        ...prev,
        {
          id: `rt-${Date.now()}`,
          source: 'runtime',
          severity: 'error',
          message,
          createdAt: new Date().toISOString(),
        },
      ];
    });
  }, []);

  const handleSelectFile = (path: string) => {
    setActiveFilePath(path);
    if (!openTabs.includes(path)) {
      setOpenTabs((prev) => [...prev, path]);
    }
  };

  const handleCloseTab = (path: string) => {
    const next = openTabs.filter((t) => t !== path);
    setOpenTabs(next);
    if (activeFilePath === path) {
      setActiveFilePath(next[next.length - 1] ?? null);
    }
  };

  const handleChangeFile = (path: string, content: string) => {
    const now = new Date().toISOString();
    const updatedFiles = project.files.map((f) =>
      f.path === path ? { ...f, content, updatedAt: now } : f
    );
    setRuntimeIssues([]);
    setUnsavedPaths((prev) => new Set(prev).add(path));
    onUpdateProject({
      ...project,
      files: updatedFiles,
      context: extractArchitecturalContext(project.framework, updatedFiles, project.context),
      updatedAt: now,
    });
  };

  const handleSaveCheckpoint = () => {
    const now = new Date().toISOString();
    const ver: ProjectVersion = {
      id: crypto.randomUUID(),
      projectId: project.id,
      label: `v${project.versions.length + 1} — Manual checkpoint`,
      summary: `Saved ${project.files.length} files`,
      snapshot: structuredClone(project.files),
      createdAt: now,
    };
    setUnsavedPaths(new Set());
    onUpdateProject({
      ...project,
      versions: [ver, ...project.versions],
      updatedAt: now,
    });
  };

  const handleCreateFile = (path: string) => {
    if (project.files.some((f) => f.path === path)) return;
    const now = new Date().toISOString();
    const newFile = { path, content: '', language: inferLanguage(path), updatedAt: now };
    onUpdateProject({
      ...project,
      files: [...project.files, newFile],
      updatedAt: now,
    });
    handleSelectFile(path);
  };

  const handleRenameFile = (oldPath: string, newPath: string) => {
    const now = new Date().toISOString();
    const updatedFiles = project.files.map((f) =>
      f.path === oldPath ? { ...f, path: newPath, language: inferLanguage(newPath), updatedAt: now } : f
    );
    setOpenTabs((prev) => prev.map((t) => (t === oldPath ? newPath : t)));
    if (activeFilePath === oldPath) setActiveFilePath(newPath);
    onUpdateProject({ ...project, files: updatedFiles, updatedAt: now });
  };

  const handleDeleteFile = (path: string) => {
    const now = new Date().toISOString();
    onUpdateProject({
      ...project,
      files: project.files.filter((f) => f.path !== path),
      updatedAt: now,
    });
    handleCloseTab(path);
  };

  const handleRestoreVersion = (versionId: string) => {
    const target = project.versions.find((v) => v.id === versionId);
    if (!target) return;
    const now = new Date().toISOString();
    onUpdateProject({
      ...project,
      files: structuredClone(target.snapshot),
      updatedAt: now,
    });
    if (target.snapshot[0]) {
      setActiveFilePath(target.snapshot[0].path);
      setOpenTabs([target.snapshot[0].path]);
    }
  };

  const applyOperations = (
    baseProject: Project,
    result: Awaited<ReturnType<typeof generateWithProvider>>,
    promptLabel: string
  ) => {
    const preAiCheckpoint: ProjectVersion = {
      id: crypto.randomUUID(),
      projectId: baseProject.id,
      label: `v${baseProject.versions.length + 1} — Pre-AI snapshot`,
      summary: promptLabel.slice(0, 80),
      snapshot: structuredClone(baseProject.files),
      createdAt: new Date().toISOString(),
    };

    let nextFiles = [...baseProject.files];
    for (const op of result.operations) {
      if (op.action === 'delete') {
        nextFiles = nextFiles.filter((f) => f.path !== op.path);
      } else if (op.action === 'create' || op.action === 'update') {
        const exists = nextFiles.some((f) => f.path === op.path);
        if (exists) {
          nextFiles = nextFiles.map((f) =>
            f.path === op.path
              ? { ...f, content: op.content ?? f.content, updatedAt: new Date().toISOString() }
              : f
          );
        } else {
          nextFiles.push({
            path: op.path,
            content: op.content ?? '',
            language: inferLanguage(op.path),
            updatedAt: new Date().toISOString(),
          });
        }
      }
    }

    const nextContext = result.decision
      ? appendArchitecturalDecision(
          baseProject.context,
          baseProject.framework,
          nextFiles,
          result.decision
        )
      : extractArchitecturalContext(baseProject.framework, nextFiles, baseProject.context);

    const assistantMsg: ChatMessage = {
      id: crypto.randomUUID(),
      role: 'assistant',
      content: result.reply,
      plan: result.plan,
      operations: result.operations,
      provider: selectedProviderId,
      model: providers[selectedProviderId].selectedModel,
      inputTokens: result.inputTokens,
      outputTokens: result.outputTokens,
      durationMs: result.durationMs,
      createdAt: new Date().toISOString(),
    };

    recordUsage({
      projectId: baseProject.id,
      provider: selectedProviderId,
      model: providers[selectedProviderId].selectedModel,
      inputTokens: result.inputTokens,
      outputTokens: result.outputTokens,
      durationMs: result.durationMs,
      status: 'success',
    });

    setRuntimeIssues([]);
    onUpdateProject({
      ...baseProject,
      files: nextFiles,
      context: nextContext,
      messages: [...baseProject.messages, assistantMsg],
      versions: result.operations.length
        ? [preAiCheckpoint, ...baseProject.versions]
        : baseProject.versions,
      updatedAt: new Date().toISOString(),
    });

    if (result.operations[0] && result.operations[0].action !== 'delete') {
      handleSelectFile(result.operations[0].path);
    }
  };

  const handleSendPrompt = async (prompt: string) => {
    setAiError(null);
    const provider = providers[selectedProviderId];
    const userMsg: ChatMessage = {
      id: crypto.randomUUID(),
      role: 'user',
      content: prompt,
      createdAt: new Date().toISOString(),
    };
    const withUserMsg: Project = { ...project, messages: [...project.messages, userMsg] };
    onUpdateProject(withUserMsg);
    setIsGenerating(true);

    try {
      const result = await generateWithProvider(
        provider,
        prompt,
        project.files,
        project.context
      );
      applyOperations(withUserMsg, result, prompt);
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'AI generation failed.');
      recordUsage({
        projectId: project.id,
        provider: selectedProviderId,
        model: provider.selectedModel,
        inputTokens: 0,
        outputTokens: 0,
        durationMs: 0,
        status: 'error',
      });
    } finally {
      setIsGenerating(false);
    }
  };

  const handleAutoFixIssue = async (issue: ValidationIssue) => {
    setAiError(null);
    setFixingIssueId(issue.id);
    const provider = providers[selectedProviderId];
    try {
      const result = await generateErrorFixWithProvider(
        provider,
        issue,
        project.files,
        project.context
      );
      applyOperations(project, result, `Auto-fix: ${issue.message}`);
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Auto-fix failed.');
    } finally {
      setFixingIssueId(null);
    }
  };

  return (
    <div className="h-screen flex flex-col bg-white dark:bg-teron-bg text-slate-900 dark:text-slate-100 overflow-hidden">
      <header className="h-12 shrink-0 px-3 border-b border-slate-200 dark:border-teron-border bg-white dark:bg-teron-panel flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <button
            onClick={onBack}
            className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-teron-surface text-slate-400 hover:text-white"
            title="Back to Dashboard"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <span className="font-semibold text-sm">{project.name}</span>
          <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-slate-100 dark:bg-teron-surface text-slate-500">
            {project.framework}
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            onClick={() => setShowLeft((s) => !s)}
            title="Toggle Explorer"
            className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-teron-surface text-slate-400"
          >
            {showLeft ? <PanelLeftClose className="w-4 h-4" /> : <PanelLeftOpen className="w-4 h-4" />}
          </button>
          <button
            onClick={() => setShowRight((s) => !s)}
            title="Toggle AI Assistant"
            className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-teron-surface text-slate-400"
          >
            {showRight ? (
              <PanelRightClose className="w-4 h-4" />
            ) : (
              <PanelRightOpen className="w-4 h-4" />
            )}
          </button>

          <button
            onClick={handleSaveCheckpoint}
            className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-teron-border hover:bg-slate-100 dark:hover:bg-teron-surface text-xs font-medium inline-flex items-center gap-1.5"
          >
            <Save className="w-3.5 h-3.5" /> Checkpoint
          </button>

          <button
            onClick={() => exportProjectAsZip(project)}
            className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-teron-border hover:bg-slate-100 dark:hover:bg-teron-surface text-xs font-medium inline-flex items-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5" /> ZIP
          </button>

          <button
            onClick={() => setShowGitHub(true)}
            className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-teron-border hover:bg-slate-100 dark:hover:bg-teron-surface text-xs font-medium inline-flex items-center gap-1.5"
          >
            <Github className="w-3.5 h-3.5" /> GitHub
          </button>

          <button
            onClick={() => setShowDeploy(true)}
            className="px-2.5 py-1.5 rounded-lg bg-teron-accent hover:bg-indigo-500 text-white text-xs font-medium inline-flex items-center gap-1.5"
          >
            <Rocket className="w-3.5 h-3.5" /> Deploy
          </button>

          <button
            onClick={onOpenProviders}
            className="px-2.5 py-1.5 rounded-lg bg-teron-accent/15 text-teron-accent hover:bg-teron-accent/25 text-xs font-medium inline-flex items-center gap-1.5"
          >
            <KeyRound className="w-3.5 h-3.5" /> Providers
          </button>

          <button
            onClick={onToggleTheme}
            className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-teron-surface text-slate-400"
          >
            {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
        </div>
      </header>

      <div className="flex-1 flex overflow-hidden">
        {showLeft && (
          <div className="w-64 shrink-0 h-full">
            <FileExplorer
              files={project.files}
              versions={project.versions}
              context={project.context}
              activeFilePath={activeFilePath}
              onSelectFile={handleSelectFile}
              onCreateFile={handleCreateFile}
              onRenameFile={handleRenameFile}
              onDeleteFile={handleDeleteFile}
              onRestoreVersion={handleRestoreVersion}
            />
          </div>
        )}

        <div className="flex-1 min-w-0 h-full">
          <CodePreviewPanel
            files={project.files}
            openTabs={openTabs}
            activeFilePath={activeFilePath}
            unsavedPaths={unsavedPaths}
            issues={allIssues}
            isFixingIssueId={fixingIssueId}
            theme={theme}
            onSelectTab={setActiveFilePath}
            onCloseTab={handleCloseTab}
            onChangeFile={handleChangeFile}
            onRuntimeError={handleRuntimeError}
            onAutoFixIssue={handleAutoFixIssue}
          />
        </div>

        {showRight && (
          <div className="w-80 lg:w-96 shrink-0 h-full">
            <AiAssistantPanel
              messages={project.messages}
              providers={providers}
              selectedProviderId={selectedProviderId}
              isGenerating={isGenerating}
              error={aiError}
              onSelectProvider={setSelectedProviderId}
              onSelectModel={onSelectModel}
              onSendPrompt={handleSendPrompt}
              onOpenProviderSettings={onOpenProviders}
            />
          </div>
        )}
      </div>

      {showGitHub && (
        <GitHubModal
          project={project}
          onUpdateRepo={(repo) => onUpdateProject({ ...project, githubRepo: repo })}
          onClose={() => setShowGitHub(false)}
        />
      )}

      {showDeploy && (
        <DeployModal
          project={project}
          onSaveDeployment={(dep: DeploymentRecord) =>
            onUpdateProject({
              ...project,
              deployments: [dep, ...(project.deployments ?? [])],
            })
          }
          onClose={() => setShowDeploy(false)}
        />
      )}
    </div>
  );
}
