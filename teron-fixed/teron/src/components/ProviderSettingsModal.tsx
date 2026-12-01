import { useState } from 'react';
import { X, CheckCircle2, XCircle, Loader2, KeyRound, Cpu, Trash2 } from 'lucide-react';
import { AIProviderId, ProviderConfig } from '../types';
import { testProviderConnection } from '../services/aiProviderService';

interface ProviderSettingsModalProps {
  providers: Record<AIProviderId, ProviderConfig>;
  onUpdate: (updated: Record<AIProviderId, ProviderConfig>) => void;
  onClose: () => void;
}

export function ProviderSettingsModal({
  providers,
  onUpdate,
  onClose,
}: ProviderSettingsModalProps) {
  const [draft, setDraft] = useState<Record<AIProviderId, ProviderConfig>>(() =>
    structuredClone(providers)
  );
  const [testingId, setTestingId] = useState<AIProviderId | null>(null);
  const [statusMap, setStatusMap] = useState<
    Partial<Record<AIProviderId, { ok: boolean; message: string }>>
  >({});

  const updateField = <K extends keyof ProviderConfig>(
    id: AIProviderId,
    field: K,
    value: ProviderConfig[K]
  ) => {
    setDraft((prev) => ({
      ...prev,
      [id]: { ...prev[id], [field]: value },
    }));
  };

  const handleTest = async (id: AIProviderId) => {
    setTestingId(id);
    const result = await testProviderConnection(draft[id]);
    setStatusMap((prev) => ({ ...prev, [id]: { ok: result.ok, message: result.message } }));
    setDraft((prev) => ({
      ...prev,
      [id]: {
        ...prev[id],
        connected: result.ok,
        lastChecked: new Date().toISOString(),
        lastError: result.ok ? undefined : result.message,
        availableModels: result.models ?? prev[id].availableModels,
        selectedModel:
          result.models && result.models.length && !result.models.includes(prev[id].selectedModel)
            ? result.models[0]
            : prev[id].selectedModel,
      },
    }));
    setTestingId(null);
  };

  const handleSave = () => {
    onUpdate(draft);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
      <div className="w-full max-w-2xl max-h-[88vh] flex flex-col rounded-xl border border-slate-200 dark:border-teron-border bg-white dark:bg-teron-panel shadow-2xl">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-teron-border">
          <div>
            <h2 className="text-lg font-semibold">AI Providers (BYOK & Local AI)</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Keys are stored locally in your browser and never written into generated project files.
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-teron-surface"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {(Object.keys(draft) as AIProviderId[]).map((id) => {
            const p = draft[id];
            const status = statusMap[id];
            return (
              <div
                key={id}
                className="rounded-xl border border-slate-200 dark:border-teron-border bg-slate-50 dark:bg-teron-bg p-4 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    {p.mode === 'local' ? (
                      <Cpu className="w-4 h-4 text-teron-cyan" />
                    ) : (
                      <KeyRound className="w-4 h-4 text-teron-accent" />
                    )}
                    <span className="font-medium text-sm">{p.name}</span>
                    <span className="text-[11px] px-2 py-0.5 rounded-full bg-slate-200 dark:bg-teron-surface text-slate-600 dark:text-slate-300">
                      {p.mode === 'local' ? 'Local' : 'BYOK'}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    {p.connected ? (
                      <span className="inline-flex items-center gap-1 text-xs text-emerald-500">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Connected
                      </span>
                    ) : (
                      <span className="text-xs text-slate-500">Not verified</span>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {p.mode === 'byok' ? (
                    <div>
                      <label className="block text-[11px] text-slate-500 mb-1">API Key</label>
                      <div className="flex gap-1.5">
                        <input
                          type="password"
                          value={p.apiKey}
                          onChange={(e) => updateField(id, 'apiKey', e.target.value)}
                          placeholder={`Enter ${p.name} key`}
                          className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-teron-border bg-white dark:bg-teron-panel focus:outline-none focus:border-teron-accent font-mono"
                        />
                        {p.apiKey && (
                          <button
                            type="button"
                            onClick={() => {
                              updateField(id, 'apiKey', '');
                              updateField(id, 'connected', false);
                            }}
                            title="Remove key"
                            className="p-1.5 rounded-lg border border-slate-200 dark:border-teron-border hover:text-red-400"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  ) : (
                    <div>
                      <label className="block text-[11px] text-slate-500 mb-1">Ollama Base URL</label>
                      <input
                        type="text"
                        value={p.baseUrl}
                        onChange={(e) => updateField(id, 'baseUrl', e.target.value)}
                        className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-teron-border bg-white dark:bg-teron-panel focus:outline-none focus:border-teron-accent font-mono"
                      />
                    </div>
                  )}

                  <div>
                    <label className="block text-[11px] text-slate-500 mb-1">Default Model</label>
                    <select
                      value={p.selectedModel}
                      onChange={(e) => updateField(id, 'selectedModel', e.target.value)}
                      className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-teron-border bg-white dark:bg-teron-panel focus:outline-none focus:border-teron-accent"
                    >
                      {p.availableModels.map((m) => (
                        <option key={m} value={m}>
                          {m}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-1">
                  <div className="text-xs">
                    {status && (
                      <span
                        className={`inline-flex items-center gap-1.5 ${
                          status.ok ? 'text-emerald-500' : 'text-red-400'
                        }`}
                      >
                        {status.ok ? (
                          <CheckCircle2 className="w-3.5 h-3.5" />
                        ) : (
                          <XCircle className="w-3.5 h-3.5" />
                        )}
                        {status.message}
                      </span>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => handleTest(id)}
                    disabled={testingId === id}
                    className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-teron-border hover:bg-slate-100 dark:hover:bg-teron-surface text-xs font-medium inline-flex items-center gap-1.5"
                  >
                    {testingId === id && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    Test Connection
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-slate-200 dark:border-teron-border">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-lg text-sm hover:bg-slate-100 dark:hover:bg-teron-surface"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            className="px-4 py-2 rounded-lg bg-teron-accent hover:bg-indigo-500 text-white text-sm font-medium"
          >
            Save Provider Settings
          </button>
        </div>
      </div>
    </div>
  );
}
