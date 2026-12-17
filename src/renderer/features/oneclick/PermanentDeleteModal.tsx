import React, { useEffect, useRef } from 'react';
import { AlertTriangle, Bot, Loader2, Trash2 } from 'lucide-react';
import { formatBytes, type ProjectItem } from '../../types/nodevac';

interface PermanentDeleteModalProps {
  open: boolean;
  projects: ProjectItem[];
  totalBytes: number;
  isDeleting: boolean;
  isDark: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export const PermanentDeleteModal: React.FC<PermanentDeleteModalProps> = ({
  open,
  projects,
  totalBytes,
  isDeleting,
  isDark,
  onCancel,
  onConfirm,
}) => {
  const modalRef = useRef<HTMLDivElement>(null);
  const cancelButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    cancelButtonRef.current?.focus();

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (isDeleting) {
          e.preventDefault();
          return;
        }
        e.preventDefault();
        onCancel();
        return;
      }

      if (e.key === 'Tab' && modalRef.current) {
        const focusables = modalRef.current.querySelectorAll<HTMLElement>(
          'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
        );
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, isDeleting, onCancel]);

  if (!open) return null;

  const previewItems = projects.slice(0, 5);
  const remainingCount = Math.max(0, projects.length - previewItems.length);
  const noLockfileCount = projects.filter((p) => !p.hasLockfile).length;
  const activeAgentCount = projects.filter((p) => p.agentActive === true).length;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="perm-delete-title"
      aria-describedby="perm-delete-desc"
    >
      {/* Backdrop — guarded during deletion */}
      <div
        className="fixed inset-0 bg-black/60 backdrop-blur-[2px]"
        onClick={() => {
          if (!isDeleting) onCancel();
        }}
        aria-hidden="true"
      />

      <div
        ref={modalRef}
        className={`relative z-10 w-full sm:max-w-md rounded-t-2xl sm:rounded-xl border-t sm:border pb-safe shadow-2xl ${
          isDark
            ? 'bg-[#161920] border-[#242935] text-slate-100'
            : 'bg-white border-[#E2E8F0] text-[#0F172A]'
        }`}
      >
        {/* Mobile drag handle */}
        <div className="flex justify-center pt-2.5 sm:hidden" aria-hidden="true">
          <div
            className={`h-1 w-10 rounded-full ${
              isDark ? 'bg-slate-600/80' : 'bg-slate-300'
            }`}
          />
        </div>

        <div className="p-5">
          <div className="flex items-start gap-3">
            <div
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${
                isDark ? 'bg-red-500/15 text-red-400' : 'bg-red-50 text-red-600'
              }`}
            >
              <AlertTriangle className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="min-w-0 flex-1">
              <h2 id="perm-delete-title" className="text-base font-semibold">
                Permanently delete {projects.length} {projects.length === 1 ? 'folder' : 'folders'}?
              </h2>
              <p
                id="perm-delete-desc"
                className={`mt-1 text-xs leading-relaxed ${isDark ? 'text-[#94A3B8]' : 'text-slate-600'}`}
              >
                This will immediately remove <strong className={isDark ? 'text-slate-100' : 'text-slate-900'}>{formatBytes(totalBytes)}</strong> of{' '}
                <code>node_modules</code> directories, bypassing OS Trash. This action cannot be undone.
              </p>
            </div>
          </div>

          {/* Context-specific impact summary */}
          <div
            className={`mt-4 rounded-lg border p-3 text-xs ${
              isDark ? 'bg-[#0F1115] border-[#242935]' : 'bg-slate-50 border-[#E2E8F0]'
            }`}
          >
            <ul className="space-y-1.5">
              {previewItems.map((item) => (
                <li key={item.id} className="flex items-center justify-between gap-2">
                  <span className="truncate font-medium">{item.name}</span>
                  <span className={`shrink-0 tabular-nums ${isDark ? 'text-[#94A3B8]' : 'text-slate-500'}`}>
                    {formatBytes(item.sizeBytes)}
                  </span>
                </li>
              ))}
            </ul>
            {remainingCount > 0 && (
              <div className={`mt-2 pt-2 border-t text-[11px] ${isDark ? 'border-[#242935] text-[#94A3B8]' : 'border-[#E2E8F0] text-slate-500'}`}>
                and {remainingCount} more {remainingCount === 1 ? 'folder' : 'folders'}
              </div>
            )}
          </div>

          {activeAgentCount > 0 && (
            <div
              className={`mt-3 flex items-start gap-2 rounded-lg border px-3 py-2.5 text-xs ${
                isDark
                  ? 'bg-gradient-to-r from-violet-500/15 to-red-500/15 border-violet-500/40 text-violet-200'
                  : 'bg-gradient-to-r from-violet-50 to-red-50 border-violet-300 text-violet-950'
              }`}
            >
              <Bot
                className={`h-4 w-4 shrink-0 mt-0.5 ${isDark ? 'text-violet-300' : 'text-violet-600'}`}
                aria-hidden="true"
              />
              <span>
                Includes {activeAgentCount} active AI agent{' '}
                {activeAgentCount === 1 ? 'workspace' : 'workspaces'} — deleting may interrupt running tasks.
              </span>
            </div>
          )}

          {noLockfileCount > 0 && (
            <div
              className={`mt-3 flex items-center gap-2 rounded-lg border px-3 py-2 text-xs ${
                isDark
                  ? 'bg-amber-500/10 border-amber-500/30 text-amber-300'
                  : 'bg-amber-50 border-amber-300 text-amber-900'
              }`}
            >
              <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>
                Includes {noLockfileCount} {noLockfileCount === 1 ? 'project' : 'projects'} without a lockfile.
              </span>
            </div>
          )}

          {/* Safe Cancel button FIRST */}
          <div className="mt-5 flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-2.5">
            <button
              ref={cancelButtonRef}
              type="button"
              disabled={isDeleting}
              onClick={onCancel}
              className={`inline-flex min-h-[44px] sm:min-h-0 items-center justify-center rounded-lg border px-4 py-2 text-xs font-medium transition-colors disabled:opacity-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                isDark
                  ? 'border-[#242935] bg-[#0F1115] text-slate-200 hover:bg-white/[0.06]'
                  : 'border-[#E2E8F0] bg-white text-slate-700 hover:bg-slate-100'
              }`}
            >
              Cancel
            </button>

            <button
              type="button"
              disabled={isDeleting}
              onClick={onConfirm}
              className="inline-flex min-h-[44px] sm:min-h-0 items-center justify-center gap-1.5 rounded-lg bg-red-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-red-700 disabled:opacity-60 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-400 focus-visible:ring-offset-1"
            >
              {isDeleting ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                  <span>Deleting…</span>
                </>
              ) : (
                <>
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Delete Permanently ({formatBytes(totalBytes)})</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
