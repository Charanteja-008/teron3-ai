import { useEffect, useState } from 'react';
import { AIProviderId, FrameworkId, Project, ProviderConfig, UsageRecord } from './types';
import { ProjectTemplate } from './data/templates';
import { loadProviderConfigs, saveProviderConfigs } from './services/aiProviderService';
import {
  createProjectObject,
  loadLocalProjects,
  loadUsageRecords,
  saveLocalProjects,
} from './services/projectService';
import { supabase } from './lib/supabase';
import { Dashboard } from './components/Dashboard';
import { Workspace } from './components/Workspace/Workspace';
import { AuthModal } from './components/AuthModal';
import { ProviderSettingsModal } from './components/ProviderSettingsModal';
import { UsageModal } from './components/UsageModal';

export function App() {
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
  const [projects, setProjects] = useState<Project[]>(() => loadLocalProjects());
  const [activeProjectId, setActiveProjectId] = useState<string | null>(null);
  const [providers, setProviders] = useState<Record<AIProviderId, ProviderConfig>>(() =>
    loadProviderConfigs()
  );
  const [usageRecords, setUsageRecords] = useState<UsageRecord[]>(() => loadUsageRecords());
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [showAuth, setShowAuth] = useState(false);
  const [showProviders, setShowProviders] = useState(false);
  const [showUsage, setShowUsage] = useState(false);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
  }, [theme]);

  useEffect(() => {
    saveLocalProjects(projects);
  }, [projects]);

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getUser().then(({ data }) => {
      setUserEmail(data.user?.email ?? null);
    });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      setUserEmail(session?.user?.email ?? null);
    });
    return () => listener.subscription.unsubscribe();
  }, []);

  const activeProject = projects.find((p) => p.id === activeProjectId) ?? null;

  const handleCreateProject = (params: {
    name: string;
    description: string;
    framework: FrameworkId;
    template: ProjectTemplate;
  }) => {
    const project = createProjectObject({
      name: params.name,
      description: params.description,
      framework: params.framework,
      initialFiles: params.template.files,
    });
    setProjects((prev) => [project, ...prev]);
    setActiveProjectId(project.id);
  };

  const handleUpdateProject = (updated: Project) => {
    setProjects((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
    setUsageRecords(loadUsageRecords());
  };

  const handleDeleteProject = (id: string) => {
    setProjects((prev) => prev.filter((p) => p.id !== id));
    if (activeProjectId === id) setActiveProjectId(null);
  };

  const handleUpdateProviders = (updated: Record<AIProviderId, ProviderConfig>) => {
    setProviders(updated);
    saveProviderConfigs(updated);
  };

  const handleSelectModel = (providerId: AIProviderId, model: string) => {
    const updated = {
      ...providers,
      [providerId]: { ...providers[providerId], selectedModel: model },
    };
    handleUpdateProviders(updated);
  };

  const handleSignOut = async () => {
    if (supabase) await supabase.auth.signOut();
    setUserEmail(null);
  };

  return (
    <>
      {activeProject ? (
        <Workspace
          project={activeProject}
          providers={providers}
          theme={theme}
          onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
          onBack={() => setActiveProjectId(null)}
          onUpdateProject={handleUpdateProject}
          onOpenProviders={() => setShowProviders(true)}
          onSelectModel={handleSelectModel}
        />
      ) : (
        <Dashboard
          projects={projects}
          usageRecords={usageRecords}
          theme={theme}
          userEmail={userEmail}
          onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
          onOpenAuth={() => setShowAuth(true)}
          onSignOut={handleSignOut}
          onOpenProviders={() => setShowProviders(true)}
          onOpenUsage={() => setShowUsage(true)}
          onCreateProject={handleCreateProject}
          onOpenProject={setActiveProjectId}
          onDeleteProject={handleDeleteProject}
        />
      )}

      {showAuth && <AuthModal onClose={() => setShowAuth(false)} />}
      {showProviders && (
        <ProviderSettingsModal
          providers={providers}
          onUpdate={handleUpdateProviders}
          onClose={() => setShowProviders(false)}
        />
      )}
      {showUsage && <UsageModal records={usageRecords} onClose={() => setShowUsage(false)} />}
    </>
  );
}

export default App;
