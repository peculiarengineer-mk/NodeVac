import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Bot,
  Check,
  Clock,
  Copy,
  ExternalLink,
  FileStack,
  FolderOpen,
  GitBranch,
  HardDrive,
  Pin,
  PinOff,
  ShieldCheck,
  Sparkles,
  Terminal,
  X,
} from 'lucide-react';
import {
  buildAgentPrompt,
  formatBytes,
  formatDisplayPath,
  getRestoreCommand,
  type ProjectItem,
} from '../../types/nodevac';
import { isIOS } from '../../utils/platform';

interface InspectorDrawerProps {
  project: ProjectItem | null;
  selected: boolean;
  isDark: boolean;
  onClose: () => void;
  onToggleSelect: (id: string) => void;
  onReveal: (project: ProjectItem) => void;
  isProtected?: boolean;
  onToggleProtect?: (id: string) => void;
  onOpenInHerdr?: (project: ProjectItem) => void;
  onAskAgent?: (project: ProjectItem, prompt: string) => void;
}

type CopiedField = 'cmd' | 'path' | 'reinstall' | 'context' | null;

export const InspectorDrawer: React.FC<InspectorDrawerProps> = ({
  project,
  selected,
  isDark,
  onClose,
  onToggleSelect,
  onReveal,
  isProtected,
  onToggleProtect,
  onOpenInHerdr,
  onAskAgent,
}) => {
  const [copiedField, setCopiedField] = useState<CopiedField>(null);
  const ios = isIOS();

  useEffect(() => {
    if (!project) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [project, onClose]);

  useEffect(() => {
    setCopiedField(null);
  }, [project?.id]);

  if (!project) return null;

  const restoreCmd = getRestoreCommand(project.packageManager);
  const modifiedDate = new Date(project.lastModifiedMs).toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });

  const handleCopy = async (text: string, field: Exclude<CopiedField, null>) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedField(field);
      window.setTimeout(() => {
        setCopiedField((curr) => (curr === field ? null : curr));
      }, 1800);
    } catch {
      // Ignore clipboard errors in restricted environments
    }
  };

  const handleAskReinstall = () => {
    const prompt = buildAgentPrompt(project, 'reinstall');
    if (onAskAgent) {
      onAskAgent(project, prompt);
    } else {
      void handleCopy(prompt, 'reinstall');
    }
  };

  const handleCopyAgentContext = () => {
    const prompt = buildAgentPrompt(project, 'inspect');
    void handleCopy(prompt, 'context');
  };

  const hasGitContext = Boolean(project.isWorktree || project.gitBranch);

  return (
    <div
      className="fixed inset-0 z-40 flex items-end sm:items-stretch sm:justify-end"
      role="dialog"
      aria-modal="true"
      aria-labelledby="inspector-title"
    >
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/45 backdrop-blur-[1px] transition-opacity"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Responsive bottom sheet (<sm) / slide-over panel (sm+) */}
      <aside
        className={`relative z-10 flex w-full sm:max-w-md flex-col max-h-[88dvh] sm:max-h-full sm:h-full rounded-t-2xl sm:rounded-none border-t sm:border-t-0 sm:border-l shadow-2xl ${
          isDark
            ? 'bg-[#161920] border-[#242935] text-slate-100'
            : 'bg-white border-[#E2E8F0] text-[#0F172A]'
        }`}
      >
        {/* Mobile drag handle */}
        <div className="flex justify-center pt-2.5 pb-1 sm:hidden" aria-hidden="true">
          <div
            className={`h-1 w-10 rounded-full ${
              isDark ? 'bg-slate-600/80' : 'bg-slate-300'
            }`}
          />
        </div>

        {/* Header */}
        <div
          className={`flex items-center justify-between gap-3 border-b px-5 py-3.5 sm:py-4 ${
            isDark ? 'border-[#242935]' : 'border-[#E2E8F0]'
          }`}
        >
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h2 id="inspector-title" className="truncate text-base font-semibold">
                {project.name}
              </h2>
              {isProtected && (
                <span
                  className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                    isDark
                      ? 'bg-indigo-500/15 text-indigo-300 border border-indigo-500/30'
                      : 'bg-indigo-50 text-indigo-700 border border-indigo-200'
                  }`}
                >
                  <Pin className="h-2.5 w-2.5" aria-hidden="true" />
                  Protected
                </span>
              )}
            </div>
            <p className={`truncate text-xs mt-0.5 ${isDark ? 'text-[#94A3B8]' : 'text-slate-500'}`}>
              {formatDisplayPath(project.projectPath)}
            </p>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {onToggleProtect && (
              <button
                type="button"
                onClick={() => onToggleProtect(project.id)}
                aria-pressed={Boolean(isProtected)}
                aria-label={isProtected ? 'Unpin protected project' : 'Pin and protect project'}
                title={isProtected ? 'Unpin project' : 'Pin / Protect from cleanup'}
                className={`inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                  isProtected
                    ? isDark
                      ? 'border-indigo-500/40 bg-indigo-500/15 text-indigo-300 hover:bg-indigo-500/25'
                      : 'border-indigo-300 bg-indigo-50 text-indigo-700 hover:bg-indigo-100'
                    : isDark
                      ? 'border-[#242935] bg-[#0F1115] text-slate-300 hover:bg-white/[0.08]'
                      : 'border-[#E2E8F0] bg-slate-50 text-slate-600 hover:bg-slate-100'
                }`}
              >
                {isProtected ? (
                  <>
                    <PinOff className="h-3.5 w-3.5" aria-hidden="true" />
                    <span className="hidden sm:inline">Unpin</span>
                  </>
                ) : (
                  <>
                    <Pin className="h-3.5 w-3.5" aria-hidden="true" />
                    <span className="hidden sm:inline">Protect</span>
                  </>
                )}
              </button>
            )}

            <button
              type="button"
              onClick={onClose}
              aria-label="Close inspector"
              className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                isDark
                  ? 'text-slate-400 hover:bg-white/[0.08] hover:text-slate-100'
                  : 'text-slate-500 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-5">
          {/* Active AI Agent warning card */}
          {project.agentActive && (
            <div
              className={`rounded-lg border p-3.5 ${
                isDark
                  ? 'bg-violet-500/[0.12] border-violet-500/35 text-violet-200'
                  : 'bg-violet-50 border-violet-300 text-violet-950'
              }`}
            >
              <div className="flex items-start gap-2.5">
                <Bot
                  className={`h-4 w-4 shrink-0 mt-0.5 ${
                    isDark ? 'text-violet-300' : 'text-violet-600'
                  }`}
                  aria-hidden="true"
                />
                <div className="text-xs leading-relaxed">
                  <div className="font-semibold">
                    Active AI Agent Workspace
                    {project.agentName ? ` (${project.agentName})` : ''}
                  </div>
                  <p className={`mt-1 ${isDark ? 'text-violet-200/90' : 'text-violet-800'}`}>
                    An AI agent appears to be actively using this workspace. Cleaning{' '}
                    <code className="font-mono">node_modules</code> now may interrupt running builds or tests.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Git & Worktree badges */}
          {hasGitContext && (
            <div className="flex flex-wrap items-center gap-2">
              {project.isWorktree && (
                <span
                  className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium ${
                    isDark
                      ? 'bg-sky-500/10 border-sky-500/30 text-sky-300'
                      : 'bg-sky-50 border-sky-200 text-sky-700'
                  }`}
                >
                  <GitBranch className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Git Worktree</span>
                </span>
              )}
              {project.gitBranch && (
                <span
                  className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 font-mono text-xs ${
                    isDark
                      ? 'bg-[#0F1115] border-[#242935] text-slate-300'
                      : 'bg-slate-50 border-[#E2E8F0] text-slate-700'
                  }`}
                >
                  <GitBranch className="h-3 w-3 text-slate-400" aria-hidden="true" />
                  <span className="truncate max-w-[220px]">{project.gitBranch}</span>
                </span>
              )}
            </div>
          )}

          {/* Key stats grid */}
          <div className="grid grid-cols-3 gap-2.5">
            <div
              className={`rounded-lg border p-3 ${
                isDark ? 'bg-[#0F1115] border-[#242935]' : 'bg-slate-50 border-[#E2E8F0]'
              }`}
            >
              <div className={`flex items-center gap-1.5 text-[11px] ${isDark ? 'text-[#94A3B8]' : 'text-slate-500'}`}>
                <HardDrive className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Size</span>
              </div>
              <div className="mt-1 text-base font-semibold tabular-nums">
                {formatBytes(project.sizeBytes)}
              </div>
            </div>

            <div
              className={`rounded-lg border p-3 ${
                isDark ? 'bg-[#0F1115] border-[#242935]' : 'bg-slate-50 border-[#E2E8F0]'
              }`}
            >
              <div className={`flex items-center gap-1.5 text-[11px] ${isDark ? 'text-[#94A3B8]' : 'text-slate-500'}`}>
                <FileStack className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Files</span>
              </div>
              <div className="mt-1 text-base font-semibold tabular-nums">
                {project.fileCount.toLocaleString()}
              </div>
            </div>

            <div
              className={`rounded-lg border p-3 ${
                isDark ? 'bg-[#0F1115] border-[#242935]' : 'bg-slate-50 border-[#E2E8F0]'
              }`}
            >
              <div className={`flex items-center gap-1.5 text-[11px] ${isDark ? 'text-[#94A3B8]' : 'text-slate-500'}`}>
                <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Age</span>
              </div>
              <div className="mt-1 text-base font-semibold tabular-nums">
                {project.ageDays}d
              </div>
            </div>
          </div>

          {/* Lockfile trust card */}
          <div
            className={`rounded-lg border p-3.5 ${
              project.hasLockfile
                ? isDark
                  ? 'bg-emerald-500/[0.07] border-emerald-500/25'
                  : 'bg-emerald-50/80 border-emerald-200'
                : isDark
                  ? 'bg-amber-500/[0.08] border-amber-500/30'
                  : 'bg-amber-50 border-amber-300'
            }`}
          >
            <div className="flex items-start gap-2.5">
              {project.hasLockfile ? (
                <ShieldCheck className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" aria-hidden="true" />
              ) : (
                <AlertTriangle className="h-4 w-4 text-amber-500 shrink-0 mt-0.5" aria-hidden="true" />
              )}
              <div className="text-xs leading-relaxed">
                <div className="font-semibold">
                  {project.hasLockfile
                    ? `Lockfile verified (${project.packageManager})`
                    : 'No lockfile detected'}
                </div>
                <p className={`mt-1 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                  {project.hasLockfile
                    ? 'Dependencies are pinned in a lockfile. Removing node_modules is safe and reproducible.'
                    : 'No package lockfile was found in this project. Reinstalling later may resolve newer versions.'}
                </p>
              </div>
            </div>
          </div>

          {/* AI Agent & Herdr Handoff */}
          <div
            className={`rounded-lg border p-3.5 space-y-2.5 ${
              isDark
                ? 'bg-[#0F1115] border-[#242935]'
                : 'bg-slate-50/80 border-[#E2E8F0]'
            }`}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-xs font-semibold">
                <Sparkles
                  className={`h-3.5 w-3.5 ${isDark ? 'text-violet-400' : 'text-violet-600'}`}
                  aria-hidden="true"
                />
                <span>AI Agent &amp; Herdr Handoff</span>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-2">
              {onOpenInHerdr && !ios && (
                <button
                  type="button"
                  onClick={() => onOpenInHerdr(project)}
                  className={`inline-flex w-full min-h-[40px] sm:min-h-0 items-center justify-center gap-2 rounded-lg border px-3 py-2 text-xs font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 ${
                    isDark
                      ? 'border-violet-500/35 bg-violet-500/15 text-violet-200 hover:bg-violet-500/25'
                      : 'border-violet-200 bg-violet-50 text-violet-800 hover:bg-violet-100'
                  }`}
                >
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Open in Herdr</span>
                </button>
              )}

              <button
                type="button"
                onClick={handleAskReinstall}
                className={`inline-flex w-full min-h-[40px] sm:min-h-0 items-center justify-center gap-2 rounded-lg border px-3 py-2 text-xs font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                  isDark
                    ? 'border-[#242935] bg-[#161920] text-slate-200 hover:bg-white/[0.06]'
                    : 'border-[#E2E8F0] bg-white text-slate-700 hover:bg-slate-100'
                }`}
              >
                {copiedField === 'reinstall' ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-500" aria-hidden="true" />
                    <span>Reinstall Prompt Copied</span>
                  </>
                ) : (
                  <>
                    <Bot className="h-3.5 w-3.5 text-indigo-400" aria-hidden="true" />
                    <span>Ask Agent to Reinstall &amp; Verify</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleCopyAgentContext}
                className={`inline-flex w-full min-h-[40px] sm:min-h-0 items-center justify-center gap-2 rounded-lg border px-3 py-2 text-xs font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                  isDark
                    ? 'border-[#242935] bg-[#161920] text-slate-300 hover:bg-white/[0.06]'
                    : 'border-[#E2E8F0] bg-white text-slate-600 hover:bg-slate-100'
                }`}
              >
                {copiedField === 'context' ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-500" aria-hidden="true" />
                    <span>Agent Context Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Copy Agent Context</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Exact restore command */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <span className={`text-xs font-medium ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                Restore command
              </span>
              <button
                type="button"
                onClick={() => handleCopy(restoreCmd, 'cmd')}
                className={`inline-flex items-center gap-1 rounded px-2 py-0.5 text-[11px] font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                  isDark
                    ? 'text-slate-300 hover:bg-white/[0.08]'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                {copiedField === 'cmd' ? (
                  <>
                    <Check className="h-3 w-3 text-emerald-500" aria-hidden="true" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3 w-3" aria-hidden="true" />
                    <span>Copy</span>
                  </>
                )}
              </button>
            </div>
            <div
              className={`flex items-center gap-2 rounded-lg border px-3 py-2.5 font-mono text-xs ${
                isDark
                  ? 'bg-[#0F1115] border-[#242935] text-emerald-300'
                  : 'bg-slate-900 border-slate-800 text-emerald-300'
              }`}
            >
              <Terminal className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
              <code className="truncate">{restoreCmd}</code>
            </div>
          </div>

          {/* Full paths */}
          <div className="space-y-3">
            <div>
              <div className="flex items-center justify-between mb-1">
                <span className={`text-xs font-medium ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                  node_modules path
                </span>
                <button
                  type="button"
                  onClick={() => handleCopy(project.nodeModulesPath, 'path')}
                  className={`inline-flex items-center gap-1 rounded px-2 py-0.5 text-[11px] font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                    isDark
                      ? 'text-slate-300 hover:bg-white/[0.08]'
                      : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  {copiedField === 'path' ? (
                    <>
                      <Check className="h-3 w-3 text-emerald-500" aria-hidden="true" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3 w-3" aria-hidden="true" />
                      <span>Copy</span>
                    </>
                  )}
                </button>
              </div>
              <div
                className={`rounded-lg border px-3 py-2 font-mono text-[11px] break-all ${
                  isDark
                    ? 'bg-[#0F1115] border-[#242935] text-[#94A3B8]'
                    : 'bg-slate-50 border-[#E2E8F0] text-slate-600'
                }`}
              >
                {project.nodeModulesPath}
              </div>
            </div>

            <div className="flex items-center justify-between text-xs">
              <span className={isDark ? 'text-[#94A3B8]' : 'text-slate-500'}>Last modified</span>
              <span className="font-medium">{modifiedDate}</span>
            </div>
          </div>
        </div>

        {/* Footer actions */}
        <div
          className={`border-t pb-safe ${
            isDark ? 'border-[#242935] bg-[#13161C]' : 'border-[#E2E8F0] bg-slate-50/70'
          }`}
        >
          <div className="flex items-center gap-2.5 px-5 py-3.5">
            {!ios && (
              <button
                type="button"
                onClick={() => onReveal(project)}
                className={`inline-flex flex-1 min-h-[44px] sm:min-h-0 items-center justify-center gap-2 rounded-lg border px-3.5 py-2 text-xs font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                  isDark
                    ? 'border-[#242935] bg-[#161920] text-slate-200 hover:bg-white/[0.06]'
                    : 'border-[#E2E8F0] bg-white text-slate-700 hover:bg-slate-100'
                }`}
              >
                <FolderOpen className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Reveal in Finder</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => onToggleSelect(project.id)}
              className={`inline-flex flex-1 min-h-[44px] sm:min-h-0 items-center justify-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                selected
                  ? isDark
                    ? 'bg-slate-700 text-slate-100 hover:bg-slate-600'
                    : 'bg-slate-200 text-slate-900 hover:bg-slate-300'
                  : 'bg-[#059669] text-white hover:bg-[#047857]'
              }`}
            >
              {selected ? 'Deselect folder' : 'Select to clean'}
            </button>
          </div>
        </div>
      </aside>
    </div>
  );
};
