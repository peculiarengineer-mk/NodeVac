import React, { useEffect } from 'react';
import { Monitor, Moon, Sun, Trash2, X } from 'lucide-react';
import { formatDisplayPath } from '../../types/nodevac';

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
}

const STALE_OPTIONS = [14, 30, 60, 90];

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
}) => {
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

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-40 flex justify-end"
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
        className={`relative z-10 flex h-full w-full max-w-sm flex-col border-l shadow-2xl ${
          isDark
            ? 'bg-[#161920] border-[#242935] text-slate-100'
            : 'bg-white border-[#E2E8F0] text-[#0F172A]'
        }`}
      >
        <div
          className={`flex items-center justify-between border-b px-5 py-4 ${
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
