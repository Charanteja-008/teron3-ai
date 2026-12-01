import React, { useMemo, useState } from 'react';
import Editor from '@monaco-editor/react';
import {
  Code2,
  Eye,
  Monitor,
  Smartphone,
  RefreshCw,
  X,
  AlertTriangle,
  Sparkles,
  ChevronDown,
  ChevronUp,
  Loader2,
} from 'lucide-react';
import { ProjectFile, ValidationIssue } from '../../types';

interface CodePreviewPanelProps {
  files: ProjectFile[];
  openTabs: string[];
  activeFilePath: string | null;
  unsavedPaths: Set<string>;
  issues: ValidationIssue[];
  isFixingIssueId: string | null;
  theme: 'dark' | 'light';
  onSelectTab: (path: string) => void;
  onCloseTab: (path: string) => void;
  onChangeFile: (path: string, content: string) => void;
  onRuntimeError: (message: string) => void;
  onAutoFixIssue: (issue: ValidationIssue) => void;
}

function buildPreviewHtml(files: ProjectFile[]): string {
  const indexHtml = files.find((f) => f.path === 'index.html')?.content;
  const cssFiles = files
    .filter((f) => f.path.endsWith('.css'))
    .map((f) => f.content)
    .join('\n');
  const appFile = files.find(
    (f) => f.path === 'src/App.tsx' || f.path === 'src/App.jsx' || f.path === 'src/main.ts'
  );

  const bodyContent = appFile
    ? `<div id="root"></div>
       <script src="https://unpkg.com/react@18/umd/react.development.js"></script>
       <script src="https://unpkg.com/react-dom@18/umd/react-dom.development.js"></script>
       <script src="https://unpkg.com/@babel/standalone/babel.min.js"></script>
       <script>
         window.addEventListener('error', (e) => {
           window.parent.postMessage({ type: 'TERON_PREVIEW_ERROR', message: e.message }, '*');
         });
         const origErr = console.error;
         console.error = (...args) => {
           window.parent.postMessage({ type: 'TERON_PREVIEW_ERROR', message: args.map(String).join(' ') }, '*');
           origErr.apply(console, args);
         };
       </script>
       <script type="text/babel" data-presets="react,typescript">
         const { useState, useEffect, useMemo } = React;
         ${appFile.content
           .replace(/import\s+.*?from\s+['"].*?['"];?/g, '')
           .replace(/export\s+default\s+App;?/g, '')
           .replace(/export\s+function\s+App/g, 'function App')}
         const root = ReactDOM.createRoot(document.getElementById('root'));
         root.render(<App />);
       </script>`
    : '';

  if (indexHtml) {
    return indexHtml
      .replace('</head>', `<style>${cssFiles}</style></head>`)
      .replace(/<script\s+type="module"\s+src="\/src\/main\.tsx"><\/script>/i, bodyContent);
  }

  return `<!doctype html><html><head><script src="https://cdn.tailwindcss.com"></script><style>${cssFiles}</style></head><body>${bodyContent}</body></html>`;
}

export function CodePreviewPanel({
  files,
  openTabs,
  activeFilePath,
  unsavedPaths,
  issues,
  isFixingIssueId,
  theme,
  onSelectTab,
  onCloseTab,
  onChangeFile,
  onRuntimeError,
  onAutoFixIssue,
}: CodePreviewPanelProps) {
  const [viewMode, setViewMode] = useState<'code' | 'preview'>('code');
  const [device, setDevice] = useState<'desktop' | 'mobile'>('desktop');
  const [previewKey, setPreviewKey] = useState(0);
  const [showProblems, setShowProblems] = useState(false);

  const activeFile = files.find((f) => f.path === activeFilePath) ?? null;

  const srcDoc = useMemo(() => buildPreviewHtml(files), [files, previewKey]);

  React.useEffect(() => {
    const handler = (ev: MessageEvent) => {
      if (ev.data?.type === 'TERON_PREVIEW_ERROR') {
        onRuntimeError(String(ev.data.message));
      }
    };
    window.addEventListener('message', handler);
    return () => window.removeEventListener('message', handler);
  }, [onRuntimeError]);

  return (
    <div className="h-full flex flex-col bg-white dark:bg-teron-bg">
      <div className="h-10 shrink-0 flex items-center justify-between px-3 border-b border-slate-200 dark:border-teron-border bg-slate-50 dark:bg-teron-panel">
        <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
          {viewMode === 'code' &&
            openTabs.map((path) => {
              const active = path === activeFilePath;
              const dirty = unsavedPaths.has(path);
              return (
                <div
                  key={path}
                  onClick={() => onSelectTab(path)}
                  className={`flex items-center gap-1.5 px-2.5 py-1 rounded text-xs cursor-pointer shrink-0 ${
                    active
                      ? 'bg-white dark:bg-teron-bg text-slate-900 dark:text-white border border-slate-200 dark:border-teron-border'
                      : 'text-slate-500 hover:text-slate-300'
                  }`}
                >
                  <span className="font-mono text-[11px]">{path.split('/').pop()}</span>
                  {dirty && <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />}
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onCloseTab(path);
                    }}
                    className="hover:text-red-400"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              );
            })}
          {viewMode === 'preview' && (
            <span className="text-xs text-slate-500 font-medium px-2">Isolated Live Preview</span>
          )}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {viewMode === 'preview' && (
            <>
              <button
                onClick={() => setDevice('desktop')}
                title="Desktop view"
                className={`p-1.5 rounded ${
                  device === 'desktop' ? 'bg-teron-accent text-white' : 'text-slate-400'
                }`}
              >
                <Monitor className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => setDevice('mobile')}
                title="Mobile view"
                className={`p-1.5 rounded ${
                  device === 'mobile' ? 'bg-teron-accent text-white' : 'text-slate-400'
                }`}
              >
                <Smartphone className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => setPreviewKey((k) => k + 1)}
                title="Refresh preview"
                className="p-1.5 rounded text-slate-400 hover:text-white"
              >
                <RefreshCw className="w-3.5 h-3.5" />
              </button>
            </>
          )}

          <div className="flex rounded-lg border border-slate-200 dark:border-teron-border overflow-hidden ml-1">
            <button
              onClick={() => setViewMode('code')}
              className={`px-2.5 py-1 text-xs font-medium inline-flex items-center gap-1 ${
                viewMode === 'code'
                  ? 'bg-teron-accent text-white'
                  : 'text-slate-500 hover:text-slate-300'
              }`}
            >
              <Code2 className="w-3.5 h-3.5" /> Code
            </button>
            <button
              onClick={() => setViewMode('preview')}
              className={`px-2.5 py-1 text-xs font-medium inline-flex items-center gap-1 ${
                viewMode === 'preview'
                  ? 'bg-teron-accent text-white'
                  : 'text-slate-500 hover:text-slate-300'
              }`}
            >
              <Eye className="w-3.5 h-3.5" /> Preview
            </button>
          </div>
        </div>
      </div>

      <div className="flex-1 relative overflow-hidden">
        {viewMode === 'code' ? (
          activeFile ? (
            <Editor
              height="100%"
              language={activeFile.language}
              value={activeFile.content}
              theme={theme === 'dark' ? 'vs-dark' : 'light'}
              onChange={(val) => onChangeFile(activeFile.path, val ?? '')}
              options={{
                minimap: { enabled: false },
                fontSize: 13,
                fontFamily: 'JetBrains Mono, monospace',
                wordWrap: 'on',
                automaticLayout: true,
                padding: { top: 12 },
              }}
            />
          ) : (
            <div className="h-full flex items-center justify-center text-xs text-slate-500">
              Select a file from the Explorer to start editing.
            </div>
          )
        ) : (
          <div className="h-full flex flex-col items-center justify-center bg-slate-100 dark:bg-[#07090C] p-4">
            <iframe
              key={previewKey}
              title="Teron Live Preview"
              sandbox="allow-scripts"
              srcDoc={srcDoc}
              className={`h-full bg-white rounded-lg border border-slate-200 dark:border-teron-border shadow-xl transition-all ${
                device === 'mobile' ? 'w-[390px]' : 'w-full'
              }`}
            />
          </div>
        )}
      </div>

      <div className="shrink-0 border-t border-slate-200 dark:border-teron-border bg-slate-50 dark:bg-teron-panel">
        <button
          onClick={() => setShowProblems((s) => !s)}
          className="w-full h-8 px-3 flex items-center justify-between text-xs hover:bg-slate-100 dark:hover:bg-teron-surface"
        >
          <span className="inline-flex items-center gap-2 font-medium">
            <AlertTriangle
              className={`w-3.5 h-3.5 ${issues.length ? 'text-amber-400' : 'text-emerald-400'}`}
            />
            Problems & Console ({issues.length})
          </span>
          {showProblems ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
        </button>

        {showProblems && (
          <div className="max-h-44 overflow-y-auto px-3 pb-3 space-y-1.5">
            {issues.length === 0 ? (
              <p className="text-[11px] text-slate-500 py-2">No build or runtime errors detected.</p>
            ) : (
              issues.map((issue) => (
                <div
                  key={issue.id}
                  className="flex items-center justify-between gap-3 px-2.5 py-2 rounded-lg border border-red-500/20 bg-red-500/5 text-xs"
                >
                  <div className="min-w-0">
                    <span className="uppercase text-[10px] font-semibold text-red-400 mr-2">
                      {issue.source}
                    </span>
                    <span className="font-mono text-[11px] text-slate-300 break-all">
                      {issue.message}
                    </span>
                  </div>
                  <button
                    onClick={() => onAutoFixIssue(issue)}
                    disabled={isFixingIssueId === issue.id}
                    className="shrink-0 px-2.5 py-1 rounded bg-teron-accent hover:bg-indigo-500 text-white text-[11px] font-medium inline-flex items-center gap-1 disabled:opacity-50"
                  >
                    {isFixingIssueId === issue.id ? (
                      <Loader2 className="w-3 h-3 animate-spin" />
                    ) : (
                      <Sparkles className="w-3 h-3" />
                    )}
                    Auto-Fix
                  </button>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
}
