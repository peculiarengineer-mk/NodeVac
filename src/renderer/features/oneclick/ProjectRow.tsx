import React from 'react';
import { AlertTriangle, Check, FolderOpen, Info } from 'lucide-react';
import { formatBytes, formatRelativePath, type ProjectItem } from '../../types/nodevac';

interface ProjectRowProps {
  project: ProjectItem;
  rootPath: string;
  maxSizeBytes: number;
  staleDays: number;
  selected: boolean;
  isDark: boolean;
  onToggle: (id: string) => void;
  onInspect: (project: ProjectItem) => void;
  onReveal: (project: ProjectItem) => void;
}

export const ProjectRow: React.FC<ProjectRowProps> = ({
  project,
  rootPath,
  maxSizeBytes,
  staleDays,
  selected,
  isDark,
  onToggle,
  onInspect,
  onReveal,
}) => {
  const relativePath = formatRelativePath(project.projectPath, rootPath);
  const barPercent = maxSizeBytes > 0 ? Math.max(4, Math.round((project.sizeBytes / maxSizeBytes) * 100)) : 0;
  const isStale = project.ageDays >= staleDays;
  const isActive = project.ageDays < 7;

  const handleRowKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === ' ' || e.key === 'Enter') {
      if ((e.target as HTMLElement).closest('button')) return;
      e.preventDefault();
      onToggle(project.id);
    }
  };

  const ageBadgeClass = isStale
    ? isDark
      ? 'bg-amber-500/12 text-amber-300 border-amber-500/25'
      : 'bg-amber-50 text-amber-800 border-amber-200'
    : isActive
      ? isDark
        ? 'bg-emerald-500/12 text-emerald-300 border-emerald-500/25'
        : 'bg-emerald-50 text-emerald-800 border-emerald-200'
      : isDark
        ? 'bg-slate-800/80 text-slate-300 border-slate-700/80'
        : 'bg-slate-100 text-slate-700 border-slate-200';

  const lockfileBadgeClass = project.hasLockfile
    ? isDark
      ? 'bg-slate-800/80 text-slate-300 border-slate-700/70'
      : 'bg-slate-100 text-slate-700 border-slate-200'
    : isDark
      ? 'bg-amber-500/15 text-amber-300 border-amber-500/35'
      : 'bg-amber-50 text-amber-900 border-amber-300';

  return (
    <div
      role="row"
      tabIndex={0}
      aria-selected={selected}
      onKeyDown={handleRowKeyDown}
      onClick={() => onToggle(project.id)}
      style={{ scrollMarginBottom: '84px' }}
      className={`group flex items-center gap-3 px-3 py-2 border-b last:border-b-0 cursor-pointer select-none transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-indigo-500 ${
        isDark
          ? selected
            ? 'bg-indigo-500/[0.08] border-[#242935] hover:bg-indigo-500/[0.12]'
            : 'bg-transparent border-[#242935] hover:bg-white/[0.03]'
          : selected
            ? 'bg-indigo-50/70 border-[#E2E8F0] hover:bg-indigo-50'
            : 'bg-transparent border-[#E2E8F0] hover:bg-slate-50/90'
      }`}
    >
      {/* WCAG 2.2 SC 2.5.8 >= 28x28px hit target checkbox */}
      <button
        type="button"
        role="checkbox"
        aria-checked={selected}
        aria-label={`Select ${project.name} (${formatBytes(project.sizeBytes)})`}
        onClick={(e) => {
          e.stopPropagation();
          onToggle(project.id);
        }}
        className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
      >
        <span
          className={`flex h-4 w-4 items-center justify-center rounded border transition-colors ${
            selected
              ? 'bg-[#059669] border-[#059669] text-white'
              : isDark
                ? 'border-slate-600 bg-[#0F1115] group-hover:border-slate-400'
                : 'border-slate-300 bg-white group-hover:border-slate-500'
          }`}
        >
          {selected && <Check className="h-3 w-3 stroke-[3]" aria-hidden="true" />}
        </span>
      </button>

      {/* Project name + dimmed relative path */}
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2 min-w-0">
          <span
            className={`truncate text-sm font-medium ${
              isDark ? 'text-slate-100' : 'text-[#0F172A]'
            }`}
          >
            {project.name}
          </span>
        </div>
        <div
          className={`truncate text-xs ${isDark ? 'text-[#94A3B8]' : 'text-slate-500'}`}
          title={project.projectPath}
        >
          {relativePath}
        </div>
      </div>

      {/* Lockfile trust badge (WCAG 1.4.1 icon + text) */}
      <div className="hidden sm:flex shrink-0 items-center">
        <span
          className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-medium leading-4 ${lockfileBadgeClass}`}
          title={
            project.hasLockfile
              ? `Lockfile detected (${project.packageManager}) — safe to reinstall`
              : 'No lockfile detected — reinstall may resolve different dependency versions'
          }
        >
          {project.hasLockfile ? (
            <>
              <span>{project.packageManager}</span>
              <Check className="h-3 w-3 text-emerald-500 shrink-0" aria-hidden="true" />
            </>
          ) : (
            <>
              <span>no lockfile</span>
              <AlertTriangle className="h-3 w-3 shrink-0" aria-hidden="true" />
            </>
          )}
        </span>
      </div>

      {/* Age pill */}
      <div className="shrink-0 w-12 flex justify-end">
        <span
          className={`inline-flex items-center justify-center rounded-md border px-1.5 py-0.5 text-[11px] font-medium tabular-nums leading-4 ${ageBadgeClass}`}
          title={`Last modified ${project.ageDays} ${project.ageDays === 1 ? 'day' : 'days'} ago`}
        >
          {project.ageDays}d
        </span>
      </div>

      {/* Clean single-color proportional size bar */}
      <div className="hidden md:flex w-24 shrink-0 items-center">
        <div
          className={`h-1.5 w-full overflow-hidden rounded-full ${
            isDark ? 'bg-[#0F1115]' : 'bg-slate-100'
          }`}
          aria-hidden="true"
        >
          <div
            className={`h-full rounded-full transition-all duration-300 ${
              isDark ? 'bg-[#6366F1]' : 'bg-[#3B82F6]'
            }`}
            style={{ width: `${barPercent}%` }}
          />
        </div>
      </div>

      {/* Right-aligned tabular-nums size */}
      <div
        className={`w-20 shrink-0 text-right text-sm font-semibold tabular-nums ${
          isDark ? 'text-slate-100' : 'text-[#0F172A]'
        }`}
      >
        {formatBytes(project.sizeBytes)}
      </div>

      {/* Subtle hover/focus actions: Reveal + Inspect */}
      <div
        className="flex shrink-0 items-center gap-0.5 opacity-60 group-hover:opacity-100 group-focus-within:opacity-100 transition-opacity"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={() => onReveal(project)}
          aria-label={`Reveal ${project.name} in Finder`}
          title="Reveal in Finder"
          className={`flex h-7 w-7 items-center justify-center rounded-md transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
            isDark
              ? 'text-slate-400 hover:bg-white/[0.08] hover:text-slate-100'
              : 'text-slate-500 hover:bg-slate-200/70 hover:text-slate-900'
          }`}
        >
          <FolderOpen className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={() => onInspect(project)}
          aria-label={`Inspect ${project.name}`}
          title="Inspect details"
          className={`flex h-7 w-7 items-center justify-center rounded-md transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
            isDark
              ? 'text-slate-400 hover:bg-white/[0.08] hover:text-slate-100'
              : 'text-slate-500 hover:bg-slate-200/70 hover:text-slate-900'
          }`}
        >
          <Info className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
};
