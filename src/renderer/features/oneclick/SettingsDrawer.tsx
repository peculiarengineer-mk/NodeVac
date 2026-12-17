import React, { useEffect, useMemo, useState } from 'react';
import {
  Bot,
  Check,
  Copy,
  Monitor,
  Moon,
  Pin,
  PinOff,
  Sun,
  Trash2,
  Wifi,
  X,
} from 'lucide-react';
import {
  buildAgentsMdSnippet,
  formatDisplayPath,
  type AgentProvider,
  type ProjectItem,
} from '../../types/nodevac';

type ThemeOption = 'light' | 'dark' | 'system';

interface SettingsDrawerProps {
  open: boolean;
  staleDays: number;
  autoScanOnLaunch: boolean;
  theme: ThemeOption;
  savedRoots: string[];
  currentRoot: string;
  isDark: boolean;
  onClose: () => void;
  onChangeStaleDays: (days: number) => void;
  onChangeAutoScan: (enabled: boolean) => void;
  onChangeTheme: (theme: ThemeOption) => void;
  onSelectRoot: (root: string) => void;
  onRemoveRoot: (root: string) => void;
  agentProvider?: AgentProvider;
  herdrHost?: string;
  protectedIds?: string[];
  projects?: ProjectItem[];
  onChangeAgentProvider?: (provider: AgentProvider) => void;
  onChangeHerdrHost?: (host: string) => void;
  onUnprotect?: (id: string) => void;
}

const STALE_OPTIONS = [14, 30, 60, 90];

const AGENT_PROVIDERS: ReadonlyArray<{ id: AgentProvider; label: string }> = [
  { id: 'herdr', label: 'Herdr' },
  { id: 'claude', label: 'Claude' },
  { id: 'codex', label: 'Codex' },
  { id: 'custom', label: 'Custom' },
];

export const SettingsDrawer: React.FC<SettingsDrawerProps> = ({
  open,
  staleDays,
  autoScanOnLaunch,
  theme,
  savedRoots,
  currentRoot,
  isDark,
  onClose,
  onChangeStaleDays,
  onChangeAutoScan,
  onChangeTheme,
  onSelectRoot,
  onRemoveRoot,
  agentProvider,
  herdrHost,
  protectedIds,
  projects,
  onChangeAgentProvider,
  onChangeHerdrHost,
  onUnprotect,
}) => {
  const [localProvider, setLocalProvider] = useState<AgentProvider>(agentProvider ?? 'herdr');
  const [localHost, setLocalHost] = useState<string>(herdrHost ?? '');
  const [copiedSnippet, setCopiedSnippet] = useState(false);

  const activeProvider = agentProvider ?? localProvider;
  const activeHost = herdrHost ?? localHost;

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  useEffect(() => {
    if (!open) {
      setCopiedSnippet(false);
    }
  }, [open]);

  const projectById = useMemo(() => {
    const map = new Map<string, ProjectItem>();
    for (const p of projects ?? []) {
      map.set(p.id, p);
    }
    return map;
  }, [projects]);

  if (!open) return null;

  const snippet = buildAgentsMdSnippet(activeProvider);

  const handleSelectProvider = (provider: AgentProvider) => {
    setLocalProvider(provider);
    onChangeAgentProvider?.(provider);
  };

  const handleHostChange = (value: string) => {
    setLocalHost(value);
    onChangeHerdrHost?.(value);
  };

  const handleCopySnippet = async () => {
    try {
      await navigator.clipboard.writeText(snippet);
      setCopiedSnippet(true);
      window.setTimeout(() => {
        setCopiedSnippet(false);
      }, 1800);
    } catch {
      // Ignore clipboard errors in restricted environments
    }
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-end sm:items-stretch sm:justify-end"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-title"
    >
      <div
        className="fixed inset-0 bg-black/45 backdrop-blur-[1px]"
        onClick={onClose}
        aria-hidden="true"
      />

      <aside
        className={`relative z-10 flex w-full sm:max-w-sm flex-col rounded-t-2xl sm:rounded-none max-h-[88dvh] sm:max-h-full sm:h-full border-t sm:border-t-0 sm:border-l pb-safe shadow-2xl ${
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

        <div
          className={`flex items-center justify-between border-b px-5 py-3.5 sm:py-4 ${
            isDark ? 'border-[#242935]' : 'border-[#E2E8F0]'
          }`}
        >
          <h2 id="settings-title" className="text-base font-semibold">
            Settings
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className={`flex h-8 w-8 items-center justify-center rounded-lg transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
              isDark
                ? 'text-slate-400 hover:bg-white/[0.08] hover:text-slate-100'
                : 'text-slate-500 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-5 space-y-6">
          {/* Stale threshold days */}
          <div>
            <label className="block text-xs font-semibold">Stale threshold</label>
            <p className={`mt-0.5 text-xs ${isDark ? 'text-[#94A3B8]' : 'text-slate-500'}`}>
              Projects untouched for at least this many days (with a lockfile) are auto-selected after scanning.
            </p>
            <div
              className={`mt-2.5 grid grid-cols-4 gap-1 rounded-lg border p-1 ${
                isDark ? 'bg-[#0F1115] border-[#242935]' : 'bg-slate-100 border-[#E2E8F0]'
              }`}
            >
              {STALE_OPTIONS.map((days) => {
                const active = staleDays === days;
                return (
                  <button
                    key={days}
                    type="button"
                    onClick={() => onChangeStaleDays(days)}
                    className={`rounded-md py-1.5 text-xs font-medium tabular-nums transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                      active
                        ? isDark
                          ? 'bg-[#242935] text-white shadow-sm'
                          : 'bg-white text-slate-900 shadow-sm'
                        : isDark
                          ? 'text-slate-400 hover:text-slate-200'
                          : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {days}d
                  </button>
                );
              })}
            </div>
          </div>

          {/* Auto-scan on launch */}
          <div className="flex items-start justify-between gap-4">
            <div>
              <span className="block text-xs font-semibold">Auto-scan on launch</span>
              <p className={`mt-0.5 text-xs ${isDark ? 'text-[#94A3B8]' : 'text-slate-500'}`}>
                Scan your active root folder immediately when NodeVac opens.
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={autoScanOnLaunch}
              aria-label="Auto-scan on launch"
              onClick={() => onChangeAutoScan(!autoScanOnLaunch)}
              className={`relative mt-0.5 inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                autoScanOnLaunch
                  ? 'bg-[#059669]'
                  : isDark
                    ? 'bg-slate-700'
                    : 'bg-slate-300'
              }`}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${
                  autoScanOnLaunch ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>

          {/* Theme selector */}
          <div>
            <label className="block text-xs font-semibold">Appearance</label>
            <div
              className={`mt-2 grid grid-cols-3 gap-1 rounded-lg border p-1 ${
                isDark ? 'bg-[#0F1115] border-[#242935]' : 'bg-slate-100 border-[#E2E8F0]'
              }`}
            >
              {(
                [
                  { id: 'light', label: 'Light', icon: Sun },
                  { id: 'dark', label: 'Dark', icon: Moon },
                  { id: 'system', label: 'System', icon: Monitor },
                ] as const
              ).map(({ id, label, icon: Icon }) => {
                const active = theme === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => onChangeTheme(id)}
                    className={`flex items-center justify-center gap-1.5 rounded-md py-1.5 text-xs font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                      active
                        ? isDark
                          ? 'bg-[#242935] text-white shadow-sm'
                          : 'bg-white text-slate-900 shadow-sm'
                        : isDark
                          ? 'text-slate-400 hover:text-slate-200'
                          : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* AI Agent & Herdr Integration */}
          <div
            className={`space-y-4 rounded-xl border p-3.5 ${
              isDark
                ? 'bg-[#0F1115]/70 border-[#242935]'
                : 'bg-slate-50/70 border-[#E2E8F0]'
            }`}
          >
            <div className="flex items-center gap-2">
              <Bot
                className={`h-4 w-4 ${isDark ? 'text-violet-400' : 'text-violet-600'}`}
                aria-hidden="true"
              />
              <span className="text-xs font-semibold">AI Agent &amp; Herdr Integration</span>
            </div>

            {/* Agent Provider selector */}
            <div>
              <label className={`block text-[11px] font-medium ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                Agent provider
              </label>
              <div
                className={`mt-1.5 grid grid-cols-4 gap-1 rounded-lg border p-1 ${
                  isDark ? 'bg-[#161920] border-[#242935]' : 'bg-slate-100 border-[#E2E8F0]'
                }`}
              >
                {AGENT_PROVIDERS.map(({ id, label }) => {
                  const active = activeProvider === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => handleSelectProvider(id)}
                      className={`rounded-md py-1.5 text-xs font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 ${
                        active
                          ? isDark
                            ? 'bg-violet-500/25 text-violet-200 shadow-sm'
                            : 'bg-white text-violet-700 shadow-sm'
                          : isDark
                            ? 'text-slate-400 hover:text-slate-200'
                            : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Companion Host (Tailscale / LAN) */}
            <div>
              <label
                htmlFor="herdr-host-input"
                className={`flex items-center gap-1.5 text-[11px] font-medium ${
                  isDark ? 'text-slate-300' : 'text-slate-700'
                }`}
              >
                <Wifi className="h-3 w-3 text-slate-400" aria-hidden="true" />
                <span>Companion Host (Tailscale / LAN)</span>
              </label>
              <p className={`mt-0.5 text-[11px] ${isDark ? 'text-[#94A3B8]' : 'text-slate-500'}`}>
                Connect the iOS companion app to your Mac over Tailscale or local network.
              </p>
              <input
                id="herdr-host-input"
                type="text"
                value={activeHost}
                onChange={(e) => handleHostChange(e.target.value)}
                placeholder="macbook-pro.tailnet.ts.net"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                className={`mt-1.5 w-full rounded-lg border px-3 py-2 font-mono text-xs transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 ${
                  isDark
                    ? 'bg-[#161920] border-[#242935] text-slate-100 placeholder:text-slate-500'
                    : 'bg-white border-[#E2E8F0] text-slate-900 placeholder:text-slate-400'
                }`}
              />
            </div>

            {/* One-click Copy AGENTS.md Snippet card */}
            <div
              className={`rounded-lg border p-3 ${
                isDark
                  ? 'bg-[#161920] border-[#242935]'
                  : 'bg-white border-[#E2E8F0]'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold">
                  <code className="font-mono">AGENTS.md</code> Snippet
                </span>
                <button
                  type="button"
                  onClick={() => void handleCopySnippet()}
                  className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-[11px] font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 ${
                    isDark
                      ? 'border-violet-500/35 bg-violet-500/15 text-violet-200 hover:bg-violet-500/25'
                      : 'border-violet-200 bg-violet-50 text-violet-700 hover:bg-violet-100'
                  }`}
                >
                  {copiedSnippet ? (
                    <>
                      <Check className="h-3 w-3 text-emerald-500" aria-hidden="true" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3 w-3" aria-hidden="true" />
                      <span>Copy Snippet</span>
                    </>
                  )}
                </button>
              </div>
              <pre
                className={`mt-2 max-h-28 overflow-y-auto whitespace-pre-wrap rounded-md p-2 font-mono text-[10px] leading-relaxed ${
                  isDark
                    ? 'bg-[#0F1115] text-slate-300'
                    : 'bg-slate-50 text-slate-600'
                }`}
              >
                {snippet}
              </pre>
            </div>
          </div>

          {/* Protected (Pinned) Projects */}
          {protectedIds && protectedIds.length > 0 && (
            <div>
              <div className="flex items-center gap-1.5">
                <Pin className="h-3.5 w-3.5 text-indigo-400" aria-hidden="true" />
                <label className="block text-xs font-semibold">
                  Protected (Pinned) Projects ({protectedIds.length})
                </label>
              </div>
              <p className={`mt-0.5 text-xs ${isDark ? 'text-[#94A3B8]' : 'text-slate-500'}`}>
                Pinned projects are skipped during auto-selection and bulk cleanup.
              </p>
              <ul className="mt-2 space-y-1.5">
                {protectedIds.map((id) => {
                  const proj = projectById.get(id);
                  const displayName = proj ? proj.name : id;
                  const displayPath = proj ? formatDisplayPath(proj.projectPath) : null;
                  return (
                    <li
                      key={id}
                      className={`flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-xs ${
                        isDark
                          ? 'border-[#242935] bg-[#0F1115] text-slate-200'
                          : 'border-[#E2E8F0] bg-slate-50 text-slate-800'
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        <div className="truncate font-medium">{displayName}</div>
                        {displayPath && (
                          <div
                            className={`truncate font-mono text-[10px] ${
                              isDark ? 'text-[#94A3B8]' : 'text-slate-500'
                            }`}
                          >
                            {displayPath}
                          </div>
                        )}
                      </div>
                      {onUnprotect && (
                        <button
                          type="button"
                          onClick={() => onUnprotect(id)}
                          aria-label={`Unpin ${displayName}`}
                          className={`inline-flex shrink-0 items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                            isDark
                              ? 'text-slate-400 hover:bg-white/[0.08] hover:text-slate-100'
                              : 'text-slate-500 hover:bg-slate-200 hover:text-slate-900'
                          }`}
                        >
                          <PinOff className="h-3 w-3" aria-hidden="true" />
                          <span>Unpin</span>
                        </button>
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>
          )}

          {/* Saved root folders */}
          {savedRoots.length > 0 && (
            <div>
              <label className="block text-xs font-semibold">Saved folders</label>
              <ul className="mt-2 space-y-1.5">
                {savedRoots.map((root) => {
                  const isCurrent = root === currentRoot;
                  return (
                    <li
                      key={root}
                      className={`flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-xs ${
                        isCurrent
                          ? isDark
                            ? 'border-indigo-500/40 bg-indigo-500/10 text-slate-100'
                            : 'border-indigo-300 bg-indigo-50/70 text-slate-900'
                          : isDark
                            ? 'border-[#242935] bg-[#0F1115] text-slate-300'
                            : 'border-[#E2E8F0] bg-slate-50 text-slate-700'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          onSelectRoot(root);
                          onClose();
                        }}
                        className="truncate text-left flex-1 font-mono text-[11px] focus:outline-none"
                        title={root}
                      >
                        {formatDisplayPath(root)}
                      </button>
                      {savedRoots.length > 1 && (
                        <button
                          type="button"
                          onClick={() => onRemoveRoot(root)}
                          aria-label={`Remove ${formatDisplayPath(root)}`}
                          className={`rounded p-1 transition-colors ${
                            isDark
                              ? 'text-slate-500 hover:bg-white/[0.08] hover:text-red-400'
                              : 'text-slate-400 hover:bg-slate-200 hover:text-red-600'
                          }`}
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </div>
      </aside>
    </div>
  );
};
