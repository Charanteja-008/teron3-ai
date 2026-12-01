import React, { useState } from 'react';
import {
  FileCode2,
  FolderPlus,
  FilePlus,
  Trash2,
  Edit3,
  History,
  RotateCcw,
  Files,
  Cpu,
} from 'lucide-react';
import { ArchitecturalContext, ProjectFile, ProjectVersion } from '../../types';

interface FileExplorerProps {
  files: ProjectFile[];
  versions: ProjectVersion[];
  context?: ArchitecturalContext;
  activeFilePath: string | null;
  onSelectFile: (path: string) => void;
  onCreateFile: (path: string) => void;
  onRenameFile: (oldPath: string, newPath: string) => void;
  onDeleteFile: (path: string) => void;
  onRestoreVersion: (versionId: string) => void;
}

export function FileExplorer({
  files,
  versions,
  context,
  activeFilePath,
  onSelectFile,
  onCreateFile,
  onRenameFile,
  onDeleteFile,
  onRestoreVersion,
}: FileExplorerProps) {
  const [tab, setTab] = useState<'files' | 'history' | 'memory'>('files');
  const [newPath, setNewPath] = useState('');
  const [creating, setCreating] = useState<'file' | 'folder' | null>(null);
  const [renamingPath, setRenamingPath] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState('');

  const sortedFiles = [...files].sort((a, b) => a.path.localeCompare(b.path));

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = newPath.trim().replace(/^\/+/, '');
    if (!cleaned) return;
    if (creating === 'folder') {
      onCreateFile(`${cleaned.replace(/\/+$/, '')}/.keep`);
    } else {
      onCreateFile(cleaned);
    }
    setNewPath('');
    setCreating(null);
  };

  const handleRenameSubmit = (e: React.FormEvent, oldPath: string) => {
    e.preventDefault();
    const cleaned = renameValue.trim().replace(/^\/+/, '');
    if (cleaned && cleaned !== oldPath) {
      onRenameFile(oldPath, cleaned);
    }
    setRenamingPath(null);
  };

  return (
    <div className="h-full flex flex-col bg-white dark:bg-teron-panel border-r border-slate-200 dark:border-teron-border select-none">
      <div className="flex items-center border-b border-slate-200 dark:border-teron-border px-1.5 pt-2 gap-1">
        <button
          onClick={() => setTab('files')}
          className={`flex-1 py-1.5 text-[11px] font-medium rounded-t-md inline-flex items-center justify-center gap-1 ${
            tab === 'files'
              ? 'bg-slate-100 dark:bg-teron-surface text-slate-900 dark:text-white'
              : 'text-slate-500 hover:text-slate-300'
          }`}
        >
          <Files className="w-3 h-3" />
          Files
        </button>
        <button
          onClick={() => setTab('history')}
          className={`flex-1 py-1.5 text-[11px] font-medium rounded-t-md inline-flex items-center justify-center gap-1 ${
            tab === 'history'
              ? 'bg-slate-100 dark:bg-teron-surface text-slate-900 dark:text-white'
              : 'text-slate-500 hover:text-slate-300'
          }`}
        >
          <History className="w-3 h-3" />
          History
        </button>
        <button
          onClick={() => setTab('memory')}
          className={`flex-1 py-1.5 text-[11px] font-medium rounded-t-md inline-flex items-center justify-center gap-1 ${
            tab === 'memory'
              ? 'bg-slate-100 dark:bg-teron-surface text-slate-900 dark:text-white'
              : 'text-slate-500 hover:text-slate-300'
          }`}
        >
          <Cpu className="w-3 h-3" />
          Memory
        </button>
      </div>

      {tab === 'files' && (
        <>
          <div className="flex items-center justify-between px-3 py-2 border-b border-slate-100 dark:border-teron-border">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Files ({files.length})
            </span>
            <div className="flex items-center gap-1">
              <button
                onClick={() => setCreating('file')}
                title="New File"
                className="p-1 rounded hover:bg-slate-100 dark:hover:bg-teron-surface text-slate-400 hover:text-slate-200"
              >
                <FilePlus className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => setCreating('folder')}
                title="New Folder"
                className="p-1 rounded hover:bg-slate-100 dark:hover:bg-teron-surface text-slate-400 hover:text-slate-200"
              >
                <FolderPlus className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {creating && (
            <form onSubmit={handleCreateSubmit} className="p-2 border-b border-teron-border">
              <input
                autoFocus
                type="text"
                value={newPath}
                onChange={(e) => setNewPath(e.target.value)}
                onBlur={() => setCreating(null)}
                placeholder={creating === 'folder' ? 'src/components' : 'src/utils/api.ts'}
                className="w-full px-2 py-1 text-xs rounded border border-teron-accent bg-slate-50 dark:bg-teron-bg focus:outline-none font-mono"
              />
            </form>
          )}

          <div className="flex-1 overflow-y-auto py-1">
            {sortedFiles.map((file) => {
              const active = file.path === activeFilePath;
              return (
                <div
                  key={file.path}
                  onClick={() => onSelectFile(file.path)}
                  className={`group flex items-center justify-between px-3 py-1.5 cursor-pointer text-xs ${
                    active
                      ? 'bg-indigo-500/15 text-indigo-400 font-medium'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-teron-surface'
                  }`}
                >
                  {renamingPath === file.path ? (
                    <form
                      onSubmit={(e) => handleRenameSubmit(e, file.path)}
                      onClick={(e) => e.stopPropagation()}
                      className="flex-1"
                    >
                      <input
                        autoFocus
                        value={renameValue}
                        onChange={(e) => setRenameValue(e.target.value)}
                        onBlur={() => setRenamingPath(null)}
                        className="w-full px-1.5 py-0.5 text-xs rounded border border-teron-accent bg-teron-bg font-mono"
                      />
                    </form>
                  ) : (
                    <>
                      <div className="flex items-center gap-2 truncate">
                        <FileCode2 className="w-3.5 h-3.5 shrink-0 opacity-70" />
                        <span className="truncate font-mono text-[11px]">{file.path}</span>
                      </div>
                      <div className="hidden group-hover:flex items-center gap-1 shrink-0">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setRenamingPath(file.path);
                            setRenameValue(file.path);
                          }}
                          title="Rename"
                          className="p-0.5 hover:text-white"
                        >
                          <Edit3 className="w-3 h-3" />
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            onDeleteFile(file.path);
                          }}
                          title="Delete"
                          className="p-0.5 hover:text-red-400"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </>
                  )}
                </div>
              );
            })}
          </div>
        </>
      )}

      {tab === 'history' && (
        <div className="flex-1 overflow-y-auto p-3 space-y-2.5">
          {versions.map((ver) => (
            <div
              key={ver.id}
              className="rounded-lg border border-slate-200 dark:border-teron-border bg-slate-50 dark:bg-teron-bg p-2.5 space-y-1.5"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium truncate">{ver.label}</span>
                <button
                  onClick={() => onRestoreVersion(ver.id)}
                  title="Restore this checkpoint"
                  className="text-[11px] text-teron-accent hover:underline inline-flex items-center gap-1 shrink-0"
                >
                  <RotateCcw className="w-3 h-3" /> Restore
                </button>
              </div>
              <p className="text-[11px] text-slate-500 line-clamp-2">{ver.summary}</p>
              <div className="text-[10px] text-slate-500">
                {new Date(ver.createdAt).toLocaleTimeString()} · {ver.snapshot.length} files
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'memory' && (
        <div className="flex-1 overflow-y-auto p-3 space-y-4 text-xs">
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1">
              Framework
            </div>
            <div className="font-mono text-[11px] text-teron-cyan">
              {context?.framework ?? 'react-vite-tailwind'}
            </div>
          </div>

          <div>
            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1">
              Dependencies ({context?.dependencies.length ?? 0})
            </div>
            <div className="flex flex-wrap gap-1">
              {(context?.dependencies ?? []).map((dep) => (
                <span
                  key={dep}
                  className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-teron-bg border border-slate-200 dark:border-teron-border font-mono text-[10px]"
                >
                  {dep}
                </span>
              ))}
            </div>
          </div>

          <div>
            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1">
              Conventions
            </div>
            <ul className="space-y-1 text-[11px] text-slate-400 list-disc pl-4">
              {(context?.conventions ?? []).map((c, i) => (
                <li key={i}>{c}</li>
              ))}
            </ul>
          </div>

          <div>
            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1">
              Architectural Decisions
            </div>
            {context?.decisions.length ? (
              <ul className="space-y-1.5 text-[11px] text-slate-400 list-disc pl-4">
                {context.decisions.map((d, i) => (
                  <li key={i}>{d}</li>
                ))}
              </ul>
            ) : (
              <p className="text-[11px] text-slate-500">
                Decisions made during AI sessions will be recorded here automatically.
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
