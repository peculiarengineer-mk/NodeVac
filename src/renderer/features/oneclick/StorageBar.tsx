import React, { useMemo } from 'react';
import { Bot, GitBranch, Shield } from 'lucide-react';
import { formatBytes, type ProjectItem } from '../../types/nodevac';

interface StorageBarProps {
  projects: ProjectItem[];
  totalSizeBytes: number;
  selectedCount: number;
  selectedBytes: number;
  staleAutoSelectedCount: number;
  staleAutoSelectedBytes: number;
  isDark: boolean;
  isScanning: boolean;
  protectedCount?: number;
  activeAgentCount?: number;
  worktreeBytes?: number;
}

const SEGMENT_COLORS_DARK = ['#6366F1', '#3B82F6', '#0EA5E9', '#334155'];
const SEGMENT_COLORS_LIGHT = ['#4F46E5', '#2563EB', '#0284C7', '#CBD5E1'];

export const StorageBar: React.FC<StorageBarProps> = ({
  projects,
  totalSizeBytes,
  selectedCount,
  selectedBytes,
  staleAutoSelectedCount,
  staleAutoSelectedBytes,
  isDark,
  isScanning,
  protectedCount = 0,
  activeAgentCount = 0,
  worktreeBytes = 0,
}) => {
  const segments = useMemo(() => {
    if (projects.length === 0 || totalSizeBytes <= 0) return [];
    const sorted = [...projects].sort((a, b) => b.sizeBytes - a.sizeBytes);
    const topThree = sorted.slice(0, 3);
    const rest = sorted.slice(3);
    const colors = isDark ? SEGMENT_COLORS_DARK : SEGMENT_COLORS_LIGHT;

    const list = topThree.map((item, idx) => ({
      id: item.id,
      label: item.name,
      bytes: item.sizeBytes,
      pct: Math.max((item.sizeBytes / totalSizeBytes) * 100, 1.5),
      color: colors[idx],
    }));

    if (rest.length > 0) {
      const otherBytes = rest.reduce((sum, item) => sum + item.sizeBytes, 0);
      list.push({
        id: '__other__',
        label: `Other ${rest.length} ${rest.length === 1 ? 'project' : 'projects'}`,
        bytes: otherBytes,
        pct: Math.max((otherBytes / totalSizeBytes) * 100, 1.5),
        color: colors[3],
      });
    }

    return list;
  }, [projects, totalSizeBytes, isDark]);

  const showAutoSelectedCopy =
    staleAutoSelectedCount > 0 &&
    selectedCount === staleAutoSelectedCount &&
    selectedBytes === staleAutoSelectedBytes;

  const hasMetadataStrip = activeAgentCount > 0 || protectedCount > 0 || worktreeBytes > 0;

  return (
    <section
      aria-label="Storage summary"
      className={`rounded-xl border px-4 py-3 transition-colors ${
        isDark
          ? 'bg-[#161920] border-[#242935]'
          : 'bg-[#FFFFFF] border-[#E2E8F0] shadow-[0_1px_2px_rgba(15,23,42,0.04)]'
      }`}
    >
      {/* Compact 1-line summary */}
      <div className="flex flex-wrap items-baseline justify-between gap-2 mb-2.5">
        <div className="flex items-baseline gap-2">
          <span
            className={`text-base font-semibold tracking-tight tabular-nums ${
              isDark ? 'text-slate-100' : 'text-[#0F172A]'
            }`}
          >
            {isScanning && projects.length === 0 ? 'Scanning…' : `${formatBytes(totalSizeBytes)} reclaimable`}
          </span>
          {projects.length > 0 && (
            <span className={`text-xs tabular-nums ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
              across {projects.length} {projects.length === 1 ? 'folder' : 'folders'}
            </span>
          )}
        </div>

        <div className={`text-xs tabular-nums ${isDark ? 'text-[#94A3B8]' : 'text-slate-600'}`}>
          {selectedCount > 0 ? (
            showAutoSelectedCopy ? (
              <span>
                {staleAutoSelectedCount} stale {staleAutoSelectedCount === 1 ? 'folder' : 'folders'} auto-selected (
                <span className={isDark ? 'text-slate-200 font-medium' : 'text-slate-900 font-medium'}>
                  {formatBytes(staleAutoSelectedBytes)}
                </span>
                )
              </span>
            ) : (
              <span>
                {selectedCount} {selectedCount === 1 ? 'folder' : 'folders'} selected (
                <span className={isDark ? 'text-slate-200 font-medium' : 'text-slate-900 font-medium'}>
                  {formatBytes(selectedBytes)}
                </span>
                )
              </span>
            )
          ) : (
            <span>No folders selected</span>
          )}
        </div>
      </div>

      {/* Sleek 8px rounded multi-segment horizontal bar */}
      <div
        role="img"
        aria-label={
          segments.length > 0
            ? `Storage breakdown: ${segments.map((s) => `${s.label} ${formatBytes(s.bytes)}`).join(', ')}`
            : 'No storage data'
        }
        className={`h-2 w-full overflow-hidden rounded-full flex gap-[2px] ${
          isDark ? 'bg-[#0F1115]' : 'bg-slate-100'
        }`}
      >
        {segments.map((seg) => (
          <div
            key={seg.id}
            style={{ width: `${seg.pct}%`, backgroundColor: seg.color }}
            title={`${seg.label}: ${formatBytes(seg.bytes)}`}
            className="h-full first:rounded-l-full last:rounded-r-full transition-all duration-300"
          />
        ))}
      </div>

      {/* Concise legend */}
      {segments.length > 0 && (
        <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
          {segments.map((seg) => (
            <div key={seg.id} className="flex items-center gap-1.5 min-w-0">
              <span
                className="inline-block h-2 w-2 rounded-full shrink-0"
                style={{ backgroundColor: seg.color }}
                aria-hidden="true"
              />
              <span
                className={`truncate max-w-[160px] ${
                  isDark ? 'text-slate-300' : 'text-slate-700'
                }`}
              >
                {seg.label}
              </span>
              <span
                className={`tabular-nums shrink-0 ${
                  isDark ? 'text-[#94A3B8]' : 'text-slate-500'
                }`}
              >
                {formatBytes(seg.bytes)}
              </span>
            </div>
          ))}
        </div>
      )}

      {/* Compact agent / protection / worktree metadata strip */}
      {hasMetadataStrip && (
        <div
          className={`mt-2.5 pt-2 border-t flex flex-wrap items-center gap-x-2.5 gap-y-1.5 text-[11px] font-medium ${
            isDark ? 'border-[#242935]' : 'border-slate-100'
          }`}
        >
          {activeAgentCount > 0 && (
            <span
              className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 tabular-nums ${
                isDark
                  ? 'bg-emerald-500/12 text-emerald-300 border-emerald-500/30'
                  : 'bg-emerald-50 text-emerald-800 border-emerald-200'
              }`}
            >
              <span
                className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse motion-reduce:animate-none shrink-0"
                aria-hidden="true"
              />
              <Bot className="h-3 w-3 shrink-0" aria-hidden="true" />
              <span>
                {activeAgentCount} active {activeAgentCount === 1 ? 'agent' : 'agents'} protected
              </span>
            </span>
          )}
          {protectedCount > 0 && (
            <span
              className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 tabular-nums ${
                isDark
                  ? 'bg-violet-500/12 text-violet-300 border-violet-500/30'
                  : 'bg-violet-50 text-violet-800 border-violet-200'
              }`}
            >
              <Shield className="h-3 w-3 shrink-0" aria-hidden="true" />
              <span>
                {protectedCount} pinned {protectedCount === 1 ? 'project' : 'projects'}
              </span>
            </span>
          )}
          {worktreeBytes > 0 && (
            <span
              className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 tabular-nums ${
                isDark
                  ? 'bg-sky-500/12 text-sky-300 border-sky-500/30'
                  : 'bg-sky-50 text-sky-800 border-sky-200'
              }`}
            >
              <GitBranch className="h-3 w-3 shrink-0" aria-hidden="true" />
              <span>{formatBytes(worktreeBytes)} in idle worktrees</span>
            </span>
          )}
        </div>
      )}
    </section>
  );
};
