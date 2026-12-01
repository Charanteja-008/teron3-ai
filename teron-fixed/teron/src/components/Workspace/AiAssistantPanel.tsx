import React, { useRef, useState } from 'react';
import { Send, Loader2, Sparkles, AlertCircle, FileCheck2, Clock } from 'lucide-react';
import { AIProviderId, ChatMessage, ProviderConfig } from '../../types';

interface AiAssistantPanelProps {
  messages: ChatMessage[];
  providers: Record<AIProviderId, ProviderConfig>;
  selectedProviderId: AIProviderId;
  isGenerating: boolean;
  error: string | null;
  onSelectProvider: (id: AIProviderId) => void;
  onSelectModel: (providerId: AIProviderId, model: string) => void;
  onSendPrompt: (prompt: string) => void;
  onOpenProviderSettings: () => void;
}

export function AiAssistantPanel({
  messages,
  providers,
  selectedProviderId,
  isGenerating,
  error,
  onSelectProvider,
  onSelectModel,
  onSendPrompt,
  onOpenProviderSettings,
}: AiAssistantPanelProps) {
  const [input, setInput] = useState('');
  const endRef = useRef<HTMLDivElement>(null);
  const currentProvider = providers[selectedProviderId];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || isGenerating) return;
    onSendPrompt(trimmed);
    setInput('');
    setTimeout(() => endRef.current?.scrollIntoView({ behavior: 'smooth' }), 50);
  };

  return (
    <div className="h-full flex flex-col bg-white dark:bg-teron-panel border-l border-slate-200 dark:border-teron-border">
      <div className="p-3 border-b border-slate-200 dark:border-teron-border space-y-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5 text-xs font-semibold">
            <Sparkles className="w-3.5 h-3.5 text-teron-accent" />
            Teron AI Assistant
          </div>
          <button
            onClick={onOpenProviderSettings}
            className="text-[11px] text-teron-accent hover:underline"
          >
            Configure Keys
          </button>
        </div>

        <div className="grid grid-cols-2 gap-1.5">
          <select
            value={selectedProviderId}
            onChange={(e) => onSelectProvider(e.target.value as AIProviderId)}
            className="px-2 py-1 text-[11px] rounded border border-slate-200 dark:border-teron-border bg-slate-50 dark:bg-teron-bg"
          >
            {(Object.keys(providers) as AIProviderId[]).map((id) => (
              <option key={id} value={id}>
                {providers[id].name}
              </option>
            ))}
          </select>

          <select
            value={currentProvider.selectedModel}
            onChange={(e) => onSelectModel(selectedProviderId, e.target.value)}
            className="px-2 py-1 text-[11px] rounded border border-slate-200 dark:border-teron-border bg-slate-50 dark:bg-teron-bg font-mono"
          >
            {currentProvider.availableModels.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-3 space-y-3">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`rounded-xl p-3 text-xs leading-relaxed ${
              msg.role === 'user'
                ? 'bg-teron-accent/15 border border-teron-accent/30 ml-4'
                : 'bg-slate-50 dark:bg-teron-bg border border-slate-200 dark:border-teron-border mr-2'
            }`}
          >
            {msg.plan && (
              <div className="mb-2 pb-2 border-b border-slate-200 dark:border-teron-border text-[11px] text-slate-500">
                <span className="font-semibold text-teron-cyan">Plan: </span>
                {msg.plan}
              </div>
            )}
            <p className="whitespace-pre-wrap">{msg.content}</p>

            {msg.operations && msg.operations.length > 0 && (
              <div className="mt-2.5 pt-2 border-t border-slate-200 dark:border-teron-border space-y-1">
                {msg.operations.map((op, i) => (
                  <div key={i} className="flex items-center gap-1.5 text-[11px] font-mono text-emerald-400">
                    <FileCheck2 className="w-3 h-3 shrink-0" />
                    <span className="uppercase text-[10px]">{op.action}</span>
                    <span className="truncate">{op.path}</span>
                  </div>
                ))}
              </div>
            )}

            {(msg.durationMs !== undefined || msg.outputTokens !== undefined) && (
              <div className="mt-2 flex items-center gap-3 text-[10px] text-slate-500">
                {msg.model && <span className="font-mono">{msg.model}</span>}
                {msg.durationMs !== undefined && (
                  <span className="inline-flex items-center gap-1">
                    <Clock className="w-2.5 h-2.5" /> {(msg.durationMs / 1000).toFixed(1)}s
                  </span>
                )}
                {msg.outputTokens !== undefined && msg.outputTokens > 0 && (
                  <span>{(msg.inputTokens ?? 0) + msg.outputTokens} tok</span>
                )}
              </div>
            )}
          </div>
        ))}

        {isGenerating && (
          <div className="rounded-xl p-3 bg-slate-50 dark:bg-teron-bg border border-teron-border text-xs flex items-center gap-2 text-slate-400">
            <Loader2 className="w-3.5 h-3.5 animate-spin text-teron-accent" />
            Generating changes with {currentProvider.selectedModel}...
          </div>
        )}

        {error && (
          <div className="rounded-xl p-3 bg-red-500/10 border border-red-500/30 text-red-400 text-xs flex gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}
        <div ref={endRef} />
      </div>

      <form onSubmit={handleSubmit} className="p-3 border-t border-slate-200 dark:border-teron-border">
        <div className="relative">
          <textarea
            rows={3}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleSubmit(e);
              }
            }}
            placeholder="Describe a feature or modification..."
            className="w-full pr-10 pl-3 py-2.5 text-xs rounded-xl border border-slate-200 dark:border-teron-border bg-slate-50 dark:bg-teron-bg focus:outline-none focus:border-teron-accent resize-none"
          />
          <button
            type="submit"
            disabled={isGenerating || !input.trim()}
            className="absolute right-2 bottom-2.5 p-1.5 rounded-lg bg-teron-accent hover:bg-indigo-500 text-white disabled:opacity-40"
          >
            <Send className="w-3.5 h-3.5" />
          </button>
        </div>
      </form>
    </div>
  );
}
