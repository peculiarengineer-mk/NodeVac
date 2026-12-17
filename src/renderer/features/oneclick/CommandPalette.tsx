import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckSquare,
  FolderOpen,
  GitBranch,
  Moon,
  RefreshCw,
  Search,
  Settings,
  Sparkles,
  Square,
  Sun,
  X,
} from 'lucide-react';
import { formatBytes, formatRelativePath, type ProjectItem } from '../../types/nodevac';

interface CommandPaletteProps {
  open: boolean;
  projects: ProjectItem[];
  rootPath: string;
  staleDays: number;
  selectedIds: Set<string>;
  isDark: boolean;
  onClose: () => void;
  onSelectProject: (project: ProjectItem) => void;
  onSelectStale: () => void;
  onClearSelection: () => void;
  onRescan: () => void;
  onChooseFolder: () => void;
  onToggleTheme: () => void;
  onOpenSettings: () => void;
  onSelectWorktrees?: () => void;
  onOpenAgentChat?: (initialPrompt?: string) => void;
}

interface PaletteEntry {
  id: string;
  group: 'AI Agent' | 'Actions' | 'Projects';
  label: string;
  sublabel?: string;
  meta?: string;
  highlight?: boolean;
  icon: React.ReactNode;
  run: () => void;
}

export const CommandPalette: React.FC<CommandPaletteProps> = ({
  open,
  projects,
  rootPath,
  staleDays,
  selectedIds,
  isDark,
  onClose,
  onSelectProject,
  onSelectStale,
  onClearSelection,
  onRescan,
  onChooseFolder,
  onToggleTheme,
  onOpenSettings,
  onSelectWorktrees,
  onOpenAgentChat,
}) => {
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    setQuery('');
    setActiveIndex(0);
    window.requestAnimationFrame(() => inputRef.current?.focus());
  }, [open]);

  const entries = useMemo<PaletteEntry[]>(() => {
    const rawQuery = query.trim();
    const q = rawQuery.toLowerCase();

    const actions: PaletteEntry[] = [
      {
        id: 'action-select-stale',
        group: 'Actions',
        label: `Select stale projects (>${staleDays}d with lockfile)`,
        icon: <CheckSquare className="h-4 w-4 text-emerald-500" aria-hidden="true" />,
        run: () => {
          onSelectStale();
          onClose();
        },
      },
      ...(onSelectWorktrees
        ? [
            {
              id: 'action-select-worktrees',
              group: 'Actions' as const,
              label: 'Select idle worktrees',
              icon: <GitBranch className="h-4 w-4 text-sky-400" aria-hidden="true" />,
              run: () => {
                onSelectWorktrees();
                onClose();
              },
            },
          ]
        : []),
      ...(onOpenAgentChat
        ? [
            {
              id: 'action-ask-agent',
              group: 'Actions' as const,
              label: 'Ask AI Agent…',
              sublabel: 'Get help auditing or cleaning workspaces',
              icon: <Sparkles className="h-4 w-4 text-violet-400" aria-hidden="true" />,
              run: () => {
                onClose();
                onOpenAgentChat();
              },
            },
          ]
        : []),
      {
        id: 'action-clear',
        group: 'Actions',
        label: 'Clear selection',
        icon: <Square className="h-4 w-4 text-slate-400" aria-hidden="true" />,
        run: () => {
          onClearSelection();
          onClose();
        },
      },
      {
        id: 'action-rescan',
        group: 'Actions',
        label: 'Rescan current folder',
        meta: '⌘R',
        icon: <RefreshCw className="h-4 w-4 text-indigo-400" aria-hidden="true" />,
        run: () => {
          onRescan();
          onClose();
        },
      },
      {
        id: 'action-choose-folder',
        group: 'Actions',
        label: 'Choose another folder…',
        icon: <FolderOpen className="h-4 w-4 text-sky-400" aria-hidden="true" />,
        run: () => {
          onChooseFolder();
          onClose();
        },
      },
      {
        id: 'action-theme',
        group: 'Actions',
        label: isDark ? 'Switch to Light theme' : 'Switch to Dark theme',
        icon: isDark ? (
          <Sun className="h-4 w-4 text-amber-400" aria-hidden="true" />
        ) : (
          <Moon className="h-4 w-4 text-indigo-500" aria-hidden="true" />
        ),
        run: () => {
          onToggleTheme();
          onClose();
        },
      },
      {
        id: 'action-settings',
        group: 'Actions',
        label: 'Open Settings',
        meta: '⌘,',
        icon: <Settings className="h-4 w-4 text-slate-400" aria-hidden="true" />,
        run: () => {
          onClose();
          onOpenSettings();
        },
      },
    ];

    const filteredActions = q
      ? actions.filter((a) => a.label.toLowerCase().includes(q))
      : actions;

    const projectEntries: PaletteEntry[] = projects
      .filter((p) => {
        if (!q) return true;
        return (
          p.name.toLowerCase().includes(q) ||
          p.projectPath.toLowerCase().includes(q) ||
          p.packageManager.toLowerCase().includes(q)
        );
      })
      .slice(0, 12)
      .map((project) => ({
        id: `proj-${project.id}`,
        group: 'Projects',
        label: project.name,
        sublabel: formatRelativePath(project.projectPath, rootPath),
        meta: `${formatBytes(project.sizeBytes)}${selectedIds.has(project.id) ? ' · selected' : ''}`,
        icon: (
          <span
            className={`inline-block h-2 w-2 rounded-full ${
              selectedIds.has(project.id) ? 'bg-emerald-500' : 'bg-slate-400/60'
            }`}
            aria-hidden="true"
          />
        ),
        run: () => {
          onSelectProject(project);
          onClose();
        },
      }));

    const startsWithQuestion = rawQuery.startsWith('?');
    const wordCount = rawQuery ? rawQuery.split(/\s+/).length : 0;
    const promptQuery = startsWithQuestion ? rawQuery.slice(1).trim() : rawQuery;
    const showAskAgentQuery =
      Boolean(onOpenAgentChat) &&
      rawQuery.length > 0 &&
      (startsWithQuestion || (wordCount > 2 && projectEntries.length === 0));

    const agentQueryEntries: PaletteEntry[] = showAskAgentQuery
      ? [
          {
            id: 'agent-direct-query',
            group: 'AI Agent',
            label: `Ask Agent: "${promptQuery || rawQuery}"`,
            sublabel: 'Send this prompt to AI Agent Chat',
            meta: '↵ Ask',
            highlight: true,
            icon: <Sparkles className="h-4 w-4 text-violet-400" aria-hidden="true" />,
            run: () => {
              onClose();
              onOpenAgentChat?.(promptQuery || rawQuery);
            },
          },
        ]
      : [];

    return q
      ? [...agentQueryEntries, ...projectEntries, ...filteredActions]
      : [...projectEntries.slice(0, 6), ...filteredActions];
  }, [
    query,
    projects,
    rootPath,
    staleDays,
    selectedIds,
    isDark,
    onClose,
    onSelectProject,
    onSelectStale,
    onSelectWorktrees,
    onOpenAgentChat,
    onClearSelection,
    onRescan,
    onChooseFolder,
    onToggleTheme,
    onOpenSettings,
  ]);

  useEffect(() => {
    setActiveIndex((prev) => (entries.length === 0 ? 0 : Math.min(prev, entries.length - 1)));
  }, [entries.length]);

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveIndex((prev) => (entries.length > 0 ? (prev + 1) % entries.length : 0));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveIndex((prev) =>
          entries.length > 0 ? (prev - 1 + entries.length) % entries.length : 0
        );
      } else if (e.key === 'Enter') {
        if (entries[activeIndex]) {
          e.preventDefault();
          entries[activeIndex].run();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, entries, activeIndex, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-4 sm:pt-[12vh] px-4"
      role="dialog"
      aria-modal="true"
      aria-label="Command palette"
    >
      <div
        className="fixed inset-0 bg-black/55 backdrop-blur-[2px]"
        onClick={onClose}
        aria-hidden="true"
      />

      <div
        className={`relative z-10 w-full max-w-lg overflow-hidden rounded-xl border shadow-2xl ${
          isDark
            ? 'bg-[#161920] border-[#242935] text-slate-100'
            : 'bg-white border-[#E2E8F0] text-[#0F172A]'
        }`}
      >
        {/* Search input */}
        <div
          className={`flex items-center gap-2.5 border-b px-3.5 py-3 ${
            isDark ? 'border-[#242935]' : 'border-[#E2E8F0]'
          }`}
        >
          <Search className={`h-4 w-4 shrink-0 ${isDark ? 'text-slate-400' : 'text-slate-500'}`} aria-hidden="true" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActiveIndex(0);
            }}
            placeholder={
              onOpenAgentChat
                ? 'Search projects, run a command, or type ? to ask AI…'
                : 'Search projects or run a command…'
            }
            aria-label="Search projects or commands"
            className={`w-full bg-transparent text-sm focus:outline-none ${
              isDark ? 'text-slate-100 placeholder:text-slate-500' : 'text-slate-900 placeholder:text-slate-400'
            }`}
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Clear search"
              className={`rounded p-1 ${isDark ? 'text-slate-400 hover:text-slate-200' : 'text-slate-400 hover:text-slate-700'}`}
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
          <kbd
            className={`hidden sm:inline-block rounded border px-1.5 py-0.5 text-[10px] font-medium ${
              isDark ? 'border-[#242935] bg-[#0F1115] text-slate-400' : 'border-slate-200 bg-slate-100 text-slate-500'
            }`}
          >
            ESC
          </kbd>
        </div>

        {/* Results list */}
        <div className="max-h-[50dvh] sm:max-h-80 overflow-y-auto py-1.5" role="listbox">
          {entries.length === 0 ? (
            <div className={`px-4 py-8 text-center text-xs ${isDark ? 'text-[#94A3B8]' : 'text-slate-500'}`}>
              No matching projects or commands.
            </div>
          ) : (
            entries.map((entry, idx) => {
              const isActive = idx === activeIndex;
              const prevGroup = idx > 0 ? entries[idx - 1].group : null;
              const showGroupHeader = entry.group !== prevGroup;

              const rowClasses = entry.highlight
                ? isActive
                  ? isDark
                    ? 'bg-gradient-to-r from-violet-500/25 to-indigo-500/25 text-violet-100'
                    : 'bg-gradient-to-r from-violet-100 to-indigo-100 text-violet-950'
                  : isDark
                    ? 'bg-violet-500/10 text-violet-200 hover:bg-violet-500/20'
                    : 'bg-violet-50/80 text-violet-900 hover:bg-violet-100/80'
                : isActive
                  ? isDark
                    ? 'bg-indigo-500/15 text-slate-100'
                    : 'bg-indigo-50 text-slate-900'
                  : isDark
                    ? 'text-slate-300'
                    : 'text-slate-700';

              return (
                <React.Fragment key={entry.id}>
                  {showGroupHeader && (
                    <div
                      className={`px-3.5 pt-2 pb-1 text-[10px] font-semibold uppercase tracking-wider ${
                        entry.group === 'AI Agent'
                          ? isDark
                            ? 'text-violet-400'
                            : 'text-violet-600'
                          : isDark
                            ? 'text-slate-500'
                            : 'text-slate-400'
                      }`}
                    >
                      {entry.group}
                    </div>
                  )}
                  <button
                    type="button"
                    role="option"
                    aria-selected={isActive}
                    onMouseEnter={() => setActiveIndex(idx)}
                    onClick={entry.run}
                    className={`flex w-full items-center gap-3 px-3.5 py-2.5 sm:py-2 text-left text-xs transition-colors ${rowClasses}`}
                  >
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center">
                      {entry.icon}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="truncate font-medium">{entry.label}</div>
                      {entry.sublabel && (
                        <div
                          className={`truncate text-[11px] ${
                            entry.highlight
                              ? isDark
                                ? 'text-violet-300/80'
                                : 'text-violet-700/80'
                              : isDark
                                ? 'text-[#94A3B8]'
                                : 'text-slate-500'
                          }`}
                        >
                          {entry.sublabel}
                        </div>
                      )}
                    </div>
                    {entry.meta && (
                      <span
                        className={`shrink-0 text-[11px] tabular-nums ${
                          entry.highlight
                            ? isDark
                              ? 'text-violet-300'
                              : 'text-violet-700'
                            : isDark
                              ? 'text-[#94A3B8]'
                              : 'text-slate-500'
                        }`}
                      >
                        {entry.meta}
                      </span>
                    )}
                  </button>
                </React.Fragment>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
