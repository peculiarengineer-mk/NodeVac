import React from 'react';
import {
  AlertTriangle,
  Bot,
  Check,
  ExternalLink,
  FolderOpen,
  GitBranch,
  Info,
  MessageSquare,
  Shield,
} from 'lucide-react';
import { formatBytes, formatRelativePath, type ProjectItem } from '../../types/nodevac';
import { isIOS } from '../../utils/platform';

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
  isProtected?: boolean;
  onToggleProtect?: (id: string) => void;
  onOpenInHerdr?: (project: ProjectItem) => void;
  onAskAgent?: (project: ProjectItem) => void;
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
  isProtected = false,
  onToggleProtect,
  onOpenInHerdr,
  onAskAgent,
}) => {
  const relativePath = formatRelativePath(project.projectPath, rootPath);
  const barPercent = maxSizeBytes > 0 ? Math.max(4, Math.round((project.sizeBytes / maxSizeBytes) * 100)) : 0;
  const isStale = project.ageDays >= staleDays;
  const isActive = project.ageDays < 7;
  const ios = isIOS();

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

  const agentBadgeClass = isDark
    ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35'
    : 'bg-emerald-50 text-emerald-800 border-emerald-200';

  const worktreeBadgeClass = isDark
    ? 'bg-sky-500/12 text-sky-300 border-sky-500/30'
    : 'bg-sky-50 text-sky-800 border-sky-200';

  const protectedBadgeClass = isDark
    ? 'bg-indigo-500/15 text-indigo-300 border-indigo-500/35'
    : 'bg-indigo-50 text-indigo-700 border-indigo-200';

  const actionButtonClass = `flex min-h-[44px] min-w-[44px] sm:min-h-0 sm:min-w-0 sm:h-7 sm:w-7 items-center justify-center rounded-md transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
    isDark
      ? 'text-slate-400 hover:bg-white/[0.08] hover:text-slate-100'
      : 'text-slate-500 hover:bg-slate-200/70 hover:text-slate-900'
  }`;

  const hasStatusBadges = Boolean(project.agentActive || project.isWorktree || isProtected);

  const statusBadges = hasStatusBadges ? (
    <>
      {project.agentActive && (
        <span
          className={`inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-[11px] font-medium leading-4 ${agentBadgeClass}`}
          title={`An AI agent (${project.agentName || 'Agent'}) is currently active in this repository — avoid cleaning while active`}
        >
          <span
            className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse motion-reduce:animate-none shrink-0"
            aria-hidden="true"
          />
          <Bot className="h-3 w-3 shrink-0" aria-hidden="true" />
          <span className="truncate max-w-[110px]">{project.agentName || 'Agent Active'}</span>
        </span>
      )}
      {project.isWorktree && (
        <span
          className={`inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-[11px] font-medium leading-4 ${worktreeBadgeClass}`}
          title={project.gitBranch ? `Git worktree (${project.gitBranch})` : 'Git worktree'}
        >
          <GitBranch className="h-3 w-3 shrink-0" aria-hidden="true" />
          <span>Worktree</span>
        </span>
      )}
      {isProtected && (
        <span
          className={`inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-[11px] font-medium leading-4 ${protectedBadgeClass}`}
          title="Pinned and protected from cleanup"
        >
          <Shield className="h-3 w-3 shrink-0" aria-hidden="true" />
          <span>Pinned</span>
        </span>
      )}
    </>
  ) : null;

  return (
    <div
      role="row"
      tabIndex={0}
      aria-selected={selected}
      onKeyDown={handleRowKeyDown}
      onClick={() => onToggle(project.id)}
      style={{ scrollMarginBottom: '84px' }}
      className={`group flex flex-wrap items-center gap-x-2 gap-y-1 px-2 py-2 sm:flex-nowrap sm:gap-3 sm:px-3 sm:py-2 border-b last:border-b-0 cursor-pointer select-none transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-indigo-500 ${
        isDark
          ? selected
            ? 'bg-indigo-500/[0.08] border-[#242935] hover:bg-indigo-500/[0.12]'
            : 'bg-transparent border-[#242935] hover:bg-white/[0.03]'
          : selected
            ? 'bg-indigo-50/70 border-[#E2E8F0] hover:bg-indigo-50'
            : 'bg-transparent border-[#E2E8F0] hover:bg-slate-50/90'
      }`}
    >
      {/* Apple HIG 44x44pt touch target on <sm; compact 28x28px on desktop */}
      <button
        type="button"
        role="checkbox"
        aria-checked={selected}
        aria-label={`Select ${project.name} (${formatBytes(project.sizeBytes)})`}
        onClick={(e) => {
          e.stopPropagation();
          onToggle(project.id);
        }}
        className="order-1 flex min-h-[44px] min-w-[44px] sm:min-h-0 sm:min-w-0 sm:h-7 sm:w-7 shrink-0 items-center justify-center rounded-md focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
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

      {/* Project name (+ desktop status pills and dimmed relative path) */}
      <div className="order-2 min-w-0 flex-1">
        <div className="flex items-center gap-1.5 min-w-0">
          <span
            className={`truncate text-sm font-medium ${
              isDark ? 'text-slate-100' : 'text-[#0F172A]'
            }`}
          >
            {project.name}
          </span>
          {hasStatusBadges && (
            <div className="hidden sm:flex items-center gap-1 shrink-0">{statusBadges}</div>
          )}
        </div>
        <div
          className={`hidden sm:block truncate text-xs ${isDark ? 'text-[#94A3B8]' : 'text-slate-500'}`}
          title={project.projectPath}
        >
          {relativePath}
        </div>
      </div>

      {/* Right-aligned tabular-nums size (Row 1 right on <sm; Column 6 on sm+) */}
      <div
        className={`order-3 sm:order-6 shrink-0 pr-1 sm:pr-0 sm:w-20 text-right text-sm font-semibold tabular-nums ${
          isDark ? 'text-slate-100' : 'text-[#0F172A]'
        }`}
      >
        {formatBytes(project.sizeBytes)}
      </div>

      {/* Mobile Row 2 card metadata & actions; promoted to flat flex items on sm+ */}
      <div className="order-4 basis-full pl-2 pr-1 pb-0.5 flex flex-wrap items-center gap-1.5 sm:contents">
        {/* Concise relative path on <sm */}
        <div
          className={`min-w-0 max-w-full truncate text-xs sm:hidden ${
            isDark ? 'text-[#94A3B8]' : 'text-slate-500'
          }`}
          title={project.projectPath}
        >
          {relativePath}
        </div>

        {/* Always-visible Lockfile trust badge (WCAG 1.4.1 icon + text) */}
        <div className="flex shrink-0 items-center sm:order-3">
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
        <div className="shrink-0 sm:order-4 sm:w-12 flex justify-end">
          <span
            className={`inline-flex items-center justify-center rounded-md border px-1.5 py-0.5 text-[11px] font-medium tabular-nums leading-4 ${ageBadgeClass}`}
            title={`Last modified ${project.ageDays} ${project.ageDays === 1 ? 'day' : 'days'} ago`}
          >
            {project.ageDays}d
          </span>
        </div>

        {/* Mobile Agent / Worktree / Pinned pills */}
        {hasStatusBadges && (
          <div className="flex flex-wrap items-center gap-1 sm:hidden">{statusBadges}</div>
        )}

        {/* Row actions: Protect, Ask Agent, Open in Herdr, Reveal (non-iOS), Inspect */}
        <div
          className="ml-auto flex shrink-0 items-center gap-0.5 opacity-100 sm:ml-0 sm:order-7 sm:opacity-60 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100 transition-opacity"
          onClick={(e) => e.stopPropagation()}
        >
          {onToggleProtect && (
            <button
              type="button"
              aria-pressed={isProtected}
              onClick={() => onToggleProtect(project.id)}
              aria-label={isProtected ? `Unpin ${project.name}` : `Protect ${project.name} from cleanup`}
              title={isProtected ? 'Unpin project' : 'Protect from cleanup'}
              className={`flex min-h-[44px] min-w-[44px] sm:min-h-0 sm:min-w-0 sm:h-7 sm:w-7 items-center justify-center rounded-md transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                isProtected
                  ? isDark
                    ? 'text-indigo-300 bg-indigo-500/15 hover:bg-indigo-500/25'
                    : 'text-indigo-700 bg-indigo-50 hover:bg-indigo-100'
                  : isDark
                    ? 'text-slate-400 hover:bg-white/[0.08] hover:text-slate-100'
                    : 'text-slate-500 hover:bg-slate-200/70 hover:text-slate-900'
              }`}
            >
              <Shield className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
          {onAskAgent && (
            <button
              type="button"
              onClick={() => onAskAgent(project)}
              aria-label={`Ask Agent about ${project.name}`}
              title="Ask Agent"
              className={actionButtonClass}
            >
              <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
          {onOpenInHerdr && (
            <button
              type="button"
              onClick={() => onOpenInHerdr(project)}
              aria-label={`Open ${project.name} in Herdr`}
              title="Open in Herdr"
              className={actionButtonClass}
            >
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
          {!ios && (
            <button
              type="button"
              onClick={() => onReveal(project)}
              aria-label={`Reveal ${project.name} in Finder`}
              title="Reveal in Finder"
              className={actionButtonClass}
            >
              <FolderOpen className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
          <button
            type="button"
            onClick={() => onInspect(project)}
            aria-label={`Inspect ${project.name}`}
            title="Inspect details"
            className={actionButtonClass}
          >
            <Info className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Clean single-color proportional size bar (desktop md+) */}
      <div className="hidden md:flex md:order-5 w-24 shrink-0 items-center">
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
    </div>
  );
};
