import { useMemo, useState } from 'react';
import { X, Activity } from 'lucide-react';
import { UsageLimits, UsageRecord } from '../types';

const LIMITS_KEY = 'teron_usage_limits_v1';

export function loadUsageLimits(): UsageLimits {
  try {
    const raw = localStorage.getItem(LIMITS_KEY);
    return raw ? (JSON.parse(raw) as UsageLimits) : { dailyRequestLimit: 50, monthlyTokenLimit: 500000 };
  } catch {
    return { dailyRequestLimit: 50, monthlyTokenLimit: 500000 };
  }
}

interface UsageModalProps {
  records: UsageRecord[];
  onClose: () => void;
}

export function UsageModal({ records, onClose }: UsageModalProps) {
  const [limits, setLimits] = useState<UsageLimits>(() => loadUsageLimits());

  const stats = useMemo(() => {
    const today = new Date().toISOString().slice(0, 10);
    const todayCount = records.filter((r) => r.createdAt.startsWith(today)).length;
    const totalTokens = records.reduce((s, r) => s + r.inputTokens + r.outputTokens, 0);
    const errors = records.filter((r) => r.status === 'error').length;
    return { todayCount, totalTokens, errors };
  }, [records]);

  const handleSaveLimits = () => {
    localStorage.setItem(LIMITS_KEY, JSON.stringify(limits));
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
      <div className="w-full max-w-xl max-h-[85vh] flex flex-col rounded-xl border border-slate-200 dark:border-teron-border bg-white dark:bg-teron-panel shadow-2xl">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-teron-border">
          <div className="flex items-center gap-2">
            <Activity className="w-4 h-4 text-teron-cyan" />
            <h2 className="text-base font-semibold">AI Usage & Limits</h2>
          </div>
          <button onClick={onClose} className="p-1 rounded hover:bg-teron-surface">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-5 overflow-y-auto">
          <div className="grid grid-cols-3 gap-3">
            <div className="p-3 rounded-lg border border-slate-200 dark:border-teron-border bg-slate-50 dark:bg-teron-bg">
              <div className="text-[11px] text-slate-500">Requests Today</div>
              <div className="text-lg font-bold mt-0.5">
                {stats.todayCount} / {limits.dailyRequestLimit}
              </div>
            </div>
            <div className="p-3 rounded-lg border border-slate-200 dark:border-teron-border bg-slate-50 dark:bg-teron-bg">
              <div className="text-[11px] text-slate-500">Total Tokens</div>
              <div className="text-lg font-bold mt-0.5">{stats.totalTokens.toLocaleString()}</div>
            </div>
            <div className="p-3 rounded-lg border border-slate-200 dark:border-teron-border bg-slate-50 dark:bg-teron-bg">
              <div className="text-[11px] text-slate-500">Provider Errors</div>
              <div className="text-lg font-bold mt-0.5 text-red-400">{stats.errors}</div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-slate-500 mb-1">Daily Request Cap</label>
              <input
                type="number"
                min={1}
                value={limits.dailyRequestLimit}
                onChange={(e) =>
                  setLimits((l) => ({ ...l, dailyRequestLimit: Number(e.target.value) || 1 }))
                }
                className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-teron-border bg-slate-50 dark:bg-teron-bg"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-500 mb-1">Monthly Token Cap</label>
              <input
                type="number"
                min={1000}
                step={10000}
                value={limits.monthlyTokenLimit}
                onChange={(e) =>
                  setLimits((l) => ({ ...l, monthlyTokenLimit: Number(e.target.value) || 1000 }))
                }
                className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-teron-border bg-slate-50 dark:bg-teron-bg"
              />
            </div>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
              Recent Activity
            </h3>
            {records.length === 0 ? (
              <p className="text-xs text-slate-500">No AI requests recorded yet.</p>
            ) : (
              <div className="space-y-1.5 max-h-48 overflow-y-auto">
                {records.slice(0, 20).map((r) => (
                  <div
                    key={r.id}
                    className="flex items-center justify-between text-xs px-3 py-2 rounded border border-slate-200 dark:border-teron-border bg-slate-50 dark:bg-teron-bg"
                  >
                    <span className="font-mono">
                      {r.provider} · {r.model}
                    </span>
                    <span className="text-slate-500">
                      {(r.inputTokens + r.outputTokens).toLocaleString()} tok ·{' '}
                      {(r.durationMs / 1000).toFixed(1)}s
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="flex justify-end gap-2 px-6 py-4 border-t border-slate-200 dark:border-teron-border">
          <button
            onClick={handleSaveLimits}
            className="px-4 py-2 rounded-lg bg-teron-accent hover:bg-indigo-500 text-white text-xs font-medium"
          >
            Save Limits
          </button>
        </div>
      </div>
    </div>
  );
}
