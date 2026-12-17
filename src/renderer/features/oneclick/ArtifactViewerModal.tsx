import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  CheckSquare,
  Code2,
  Copy,
  FileCode2,
  FileDiff,
  FileSpreadsheet,
  FileText,
  X,
} from 'lucide-react';

export interface AgentArtifact {
  id: string;
  title: string;
  kind: 'markdown' | 'diff' | 'report' | 'json';
  summary: string;
  content: string;
  createdAt: string;
  projectIds?: string[];
}

export interface ArtifactViewerModalProps {
  artifact: AgentArtifact | null;
  isDark: boolean;
  onClose: () => void;
  onSelectProjectIds?: (ids: string[]) => void;
}

export const ARTIFACT_KIND_STYLES: Record<
  AgentArtifact['kind'],
  {
    label: string;
    badgeDark: string;
    badgeLight: string;
    accentBar: string;
    iconColorDark: string;
    iconColorLight: string;
  }
> = {
  markdown: {
    label: 'Markdown',
    badgeDark: 'bg-indigo-500/15 text-indigo-300 border-indigo-500/30',
    badgeLight: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    accentBar: 'bg-indigo-500',
    iconColorDark: 'text-indigo-400',
    iconColorLight: 'text-indigo-600',
  },
  diff: {
    label: 'Diff',
    badgeDark: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
    badgeLight: 'bg-amber-50 text-amber-800 border-amber-200',
    accentBar: 'bg-amber-500',
    iconColorDark: 'text-amber-400',
    iconColorLight: 'text-amber-600',
  },
  report: {
    label: 'Report',
    badgeDark: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
    badgeLight: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    accentBar: 'bg-emerald-500',
    iconColorDark: 'text-emerald-400',
    iconColorLight: 'text-emerald-600',
  },
  json: {
    label: 'JSON',
    badgeDark: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
    badgeLight: 'bg-sky-50 text-sky-800 border-sky-200',
    accentBar: 'bg-sky-500',
    iconColorDark: 'text-sky-400',
    iconColorLight: 'text-sky-600',
  },
};

export function renderArtifactKindIcon(kind: AgentArtifact['kind'], className: string) {
  switch (kind) {
    case 'diff':
      return <FileDiff className={className} aria-hidden="true" />;
    case 'report':
      return <FileSpreadsheet className={className} aria-hidden="true" />;
    case 'json':
      return <FileCode2 className={className} aria-hidden="true" />;
    case 'markdown':
    default:
      return <FileText className={className} aria-hidden="true" />;
  }
}

function renderInlineFormatting(text: string, isDark: boolean): React.ReactNode[] {
  const parts: React.ReactNode[] = [];
  const tokenRegex = /(`[^`]+`|\*\*[^*]+\*\*)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let keyIdx = 0;

  while ((match = tokenRegex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push(text.slice(lastIndex, match.index));
    }
    const token = match[0];
    if (token.startsWith('`') && token.endsWith('`')) {
      parts.push(
        <code
          key={`code-${keyIdx++}`}
          className={`rounded px-1.5 py-0.5 font-mono text-[11px] ${
            isDark
              ? 'bg-indigo-500/15 text-indigo-200 border border-indigo-500/25'
              : 'bg-indigo-50 text-indigo-800 border border-indigo-200/80'
          }`}
        >
          {token.slice(1, -1)}
        </code>
      );
    } else if (token.startsWith('**') && token.endsWith('**')) {
      parts.push(
        <strong
          key={`bold-${keyIdx++}`}
          className={isDark ? 'font-semibold text-slate-100' : 'font-semibold text-slate-900'}
        >
          {token.slice(2, -2)}
        </strong>
      );
    }
    lastIndex = tokenRegex.lastIndex;
  }

  if (lastIndex < text.length) {
    parts.push(text.slice(lastIndex));
  }
  return parts;
}

const MarkdownContentView: React.FC<{
  content: string;
  kind: 'markdown' | 'report';
  isDark: boolean;
}> = ({ content, kind, isDark }) => {
  const blocks = useMemo(() => {
    const lines = content.split('\n');
    const result: Array<
      | { type: 'h1' | 'h2' | 'h3'; text: string }
      | { type: 'ul'; items: string[] }
      | { type: 'ol'; items: string[] }
      | { type: 'callout'; tone: 'note' | 'warn' | 'tip'; lines: string[] }
      | { type: 'code'; lang: string; lines: string[] }
      | { type: 'hr' }
      | { type: 'p'; text: string }
    > = [];

    let i = 0;
    while (i < lines.length) {
      const line = lines[i];
      const trimmed = line.trim();

      if (!trimmed) {
        i++;
        continue;
      }

      if (trimmed.startsWith('```')) {
        const lang = trimmed.slice(3).trim();
        const codeLines: string[] = [];
        i++;
        while (i < lines.length && !lines[i].trim().startsWith('```')) {
          codeLines.push(lines[i]);
          i++;
        }
        i++; // skip closing fence
        result.push({ type: 'code', lang, lines: codeLines });
        continue;
      }

      if (/^---+$/.test(trimmed)) {
        result.push({ type: 'hr' });
        i++;
        continue;
      }

      if (trimmed.startsWith('### ')) {
        result.push({ type: 'h3', text: trimmed.slice(4) });
        i++;
        continue;
      }
      if (trimmed.startsWith('## ')) {
        result.push({ type: 'h2', text: trimmed.slice(3) });
        i++;
        continue;
      }
      if (trimmed.startsWith('# ')) {
        result.push({ type: 'h1', text: trimmed.slice(2) });
        i++;
        continue;
      }

      if (trimmed.startsWith('> ')) {
        const calloutLines: string[] = [];
        let tone: 'note' | 'warn' | 'tip' = 'note';
        while (i < lines.length && lines[i].trim().startsWith('>')) {
          const raw = lines[i].trim().replace(/^>\s?/, '');
          if (raw.startsWith('[!WARNING]') || raw.toLowerCase().startsWith('warning:')) {
            tone = 'warn';
            const rest = raw.replace(/^(\[!WARNING\]|warning:)\s*/i, '');
            if (rest) calloutLines.push(rest);
          } else if (raw.startsWith('[!TIP]') || raw.toLowerCase().startsWith('tip:')) {
            tone = 'tip';
            const rest = raw.replace(/^(\[!TIP\]|tip:)\s*/i, '');
            if (rest) calloutLines.push(rest);
          } else if (raw.startsWith('[!NOTE]')) {
            const rest = raw.replace(/^\[!NOTE\]\s*/i, '');
            if (rest) calloutLines.push(rest);
          } else if (raw) {
            calloutLines.push(raw);
          }
          i++;
        }
        result.push({ type: 'callout', tone, lines: calloutLines });
        continue;
      }

      if (/^[-*]\s+/.test(trimmed)) {
        const items: string[] = [];
        while (i < lines.length && /^[-*]\s+/.test(lines[i].trim())) {
          items.push(lines[i].trim().replace(/^[-*]\s+/, ''));
          i++;
        }
        result.push({ type: 'ul', items });
        continue;
      }

      if (/^\d+\.\s+/.test(trimmed)) {
        const items: string[] = [];
        while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
          items.push(lines[i].trim().replace(/^\d+\.\s+/, ''));
          i++;
        }
        result.push({ type: 'ol', items });
        continue;
      }

      const paraLines: string[] = [trimmed];
      i++;
      while (
        i < lines.length &&
        lines[i].trim() &&
        !lines[i].trim().startsWith('#') &&
        !lines[i].trim().startsWith('>') &&
        !lines[i].trim().startsWith('```') &&
        !/^[-*]\s+/.test(lines[i].trim()) &&
        !/^\d+\.\s+/.test(lines[i].trim()) &&
        !/^---+$/.test(lines[i].trim())
      ) {
        paraLines.push(lines[i].trim());
        i++;
      }
      result.push({ type: 'p', text: paraLines.join(' ') });
    }

    return result;
  }, [content]);

  const headingAccent =
    kind === 'report'
      ? isDark
        ? 'text-emerald-300'
        : 'text-emerald-800'
      : isDark
        ? 'text-indigo-300'
        : 'text-indigo-800';

  const bulletColor = kind === 'report' ? 'bg-emerald-500' : 'bg-indigo-500';

  return (
    <div className="space-y-3 text-xs leading-relaxed">
      {blocks.map((block, idx) => {
        switch (block.type) {
          case 'h1':
            return (
              <h3
                key={idx}
                className={`text-base font-bold tracking-tight pb-1.5 border-b ${headingAccent} ${
                  isDark ? 'border-[#242935]' : 'border-slate-200'
                }`}
              >
                {renderInlineFormatting(block.text, isDark)}
              </h3>
            );
          case 'h2':
            return (
              <h4 key={idx} className={`pt-1 text-sm font-semibold ${headingAccent}`}>
                {renderInlineFormatting(block.text, isDark)}
              </h4>
            );
          case 'h3':
            return (
              <h5
                key={idx}
                className={`text-xs font-semibold uppercase tracking-wide ${
                  isDark ? 'text-slate-300' : 'text-slate-700'
                }`}
              >
                {renderInlineFormatting(block.text, isDark)}
              </h5>
            );
          case 'hr':
            return (
              <hr
                key={idx}
                className={isDark ? 'border-[#242935]' : 'border-slate-200'}
              />
            );
          case 'ul':
            return (
              <ul key={idx} className="space-y-1.5 pl-1">
                {block.items.map((item, itemIdx) => (
                  <li key={itemIdx} className="flex items-start gap-2">
                    <span
                      className={`mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full ${bulletColor}`}
                      aria-hidden="true"
                    />
                    <span className={isDark ? 'text-slate-200' : 'text-slate-700'}>
                      {renderInlineFormatting(item, isDark)}
                    </span>
                  </li>
                ))}
              </ul>
            );
          case 'ol':
            return (
              <ol key={idx} className="space-y-1.5 pl-1">
                {block.items.map((item, itemIdx) => (
                  <li key={itemIdx} className="flex items-start gap-2">
                    <span
                      className={`shrink-0 font-mono text-[11px] font-semibold ${headingAccent}`}
                    >
                      {itemIdx + 1}.
                    </span>
                    <span className={isDark ? 'text-slate-200' : 'text-slate-700'}>
                      {renderInlineFormatting(item, isDark)}
                    </span>
                  </li>
                ))}
              </ol>
            );
          case 'callout': {
            const toneClass =
              block.tone === 'warn'
                ? isDark
                  ? 'border-amber-500/40 bg-amber-500/10 text-amber-200'
                  : 'border-amber-400 bg-amber-50 text-amber-900'
                : block.tone === 'tip'
                  ? isDark
                    ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200'
                    : 'border-emerald-400 bg-emerald-50 text-emerald-900'
                  : isDark
                    ? 'border-indigo-500/40 bg-indigo-500/10 text-indigo-200'
                    : 'border-indigo-400 bg-indigo-50 text-indigo-900';

            return (
              <div
                key={idx}
                className={`rounded-lg border-l-4 border px-3 py-2.5 space-y-1 ${toneClass}`}
              >
                {block.lines.map((line, lIdx) => (
                  <p key={lIdx}>{renderInlineFormatting(line, isDark)}</p>
                ))}
              </div>
            );
          }
          case 'code':
            return (
              <div
                key={idx}
                className={`overflow-x-auto rounded-lg border font-mono text-[11px] ${
                  isDark
                    ? 'border-[#242935] bg-[#0B0D11] text-slate-200'
                    : 'border-slate-200 bg-slate-900 text-slate-100'
                }`}
              >
                {block.lang && (
                  <div className="flex items-center gap-1.5 border-b border-white/10 px-3 py-1 text-[10px] uppercase tracking-wider text-slate-400">
                    <Code2 className="h-3 w-3" aria-hidden="true" />
                    <span>{block.lang}</span>
                  </div>
                )}
                <pre className="p-3 leading-5">{block.lines.join('\n')}</pre>
              </div>
            );
          case 'p':
          default:
            return (
              <p key={idx} className={isDark ? 'text-slate-300' : 'text-slate-700'}>
                {renderInlineFormatting(block.text, isDark)}
              </p>
            );
        }
      })}
    </div>
  );
};

const DiffContentView: React.FC<{ content: string; isDark: boolean }> = ({
  content,
  isDark,
}) => {
  const lines = useMemo(() => content.split('\n'), [content]);

  return (
    <div
      className={`overflow-x-auto rounded-lg border font-mono text-[11px] leading-5 ${
        isDark
          ? 'border-[#242935] bg-[#0B0D11]'
          : 'border-slate-200 bg-slate-50'
      }`}
    >
      <div className="min-w-max py-1.5">
        {lines.map((line, idx) => {
          const isHunk = line.startsWith('@@');
          const isFileHeader =
            line.startsWith('+++') ||
            line.startsWith('---') ||
            line.startsWith('diff --git');
          const isAdd = !isFileHeader && line.startsWith('+');
          const isRemove = !isFileHeader && line.startsWith('-');

          let rowClass = isDark ? 'text-slate-300' : 'text-slate-700';
          if (isAdd) {
            rowClass = isDark
              ? 'bg-emerald-500/15 text-emerald-300'
              : 'bg-emerald-50 text-emerald-800';
          } else if (isRemove) {
            rowClass = isDark
              ? 'bg-rose-500/15 text-rose-300'
              : 'bg-rose-50 text-rose-800';
          } else if (isHunk) {
            rowClass = isDark
              ? 'bg-violet-500/15 text-violet-300 font-semibold'
              : 'bg-violet-50 text-violet-800 font-semibold';
          } else if (isFileHeader) {
            rowClass = isDark
              ? 'bg-white/[0.04] text-amber-300 font-semibold'
              : 'bg-amber-50/70 text-amber-900 font-semibold';
          }

          return (
            <div key={idx} className={`flex items-baseline px-3 ${rowClass}`}>
              <span
                className={`mr-3 w-7 shrink-0 select-none text-right text-[10px] tabular-nums ${
                  isDark ? 'text-slate-600' : 'text-slate-400'
                }`}
              >
                {idx + 1}
              </span>
              <span className="whitespace-pre">{line || ' '}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
};

const JsonContentView: React.FC<{ content: string; isDark: boolean }> = ({
  content,
  isDark,
}) => {
  const formatted = useMemo(() => {
    try {
      return JSON.stringify(JSON.parse(content), null, 2);
    } catch {
      return content;
    }
  }, [content]);

  const lines = useMemo(() => formatted.split('\n'), [formatted]);

  const highlightJsonLine = (line: string): React.ReactNode[] => {
    const tokens: React.ReactNode[] = [];
    const regex =
      /("(?:\\u[a-fA-F0-9]{4}|\\[^u]|[^\\"])*"(\s*:)?|\b(?:true|false|null)\b|-?\d+(?:\.\d*)?(?:[eE][+-]?\d+)?)/g;
    let lastIndex = 0;
    let match: RegExpExecArray | null;
    let keyIdx = 0;

    while ((match = regex.exec(line)) !== null) {
      if (match.index > lastIndex) {
        tokens.push(
          <span
            key={`p-${keyIdx++}`}
            className={isDark ? 'text-slate-400' : 'text-slate-500'}
          >
            {line.slice(lastIndex, match.index)}
          </span>
        );
      }

      const token = match[0];
      const isKey = Boolean(match[2]);

      let colorClass = isDark ? 'text-slate-200' : 'text-slate-800';
      if (isKey) {
        colorClass = isDark ? 'text-sky-300' : 'text-indigo-700';
      } else if (token.startsWith('"')) {
        colorClass = isDark ? 'text-emerald-300' : 'text-emerald-700';
      } else if (/^-?\d/.test(token)) {
        colorClass = isDark ? 'text-amber-300' : 'text-amber-700';
      } else {
        colorClass = isDark ? 'text-violet-300' : 'text-violet-700';
      }

      if (isKey) {
        const colonIdx = token.lastIndexOf(':');
        tokens.push(
          <span key={`k-${keyIdx++}`} className={colorClass}>
            {token.slice(0, colonIdx)}
          </span>
        );
        tokens.push(
          <span
            key={`c-${keyIdx++}`}
            className={isDark ? 'text-slate-400' : 'text-slate-500'}
          >
            {token.slice(colonIdx)}
          </span>
        );
      } else {
        tokens.push(
          <span key={`v-${keyIdx++}`} className={colorClass}>
            {token}
          </span>
        );
      }

      lastIndex = regex.lastIndex;
    }

    if (lastIndex < line.length) {
      tokens.push(
        <span
          key={`tail-${keyIdx++}`}
          className={isDark ? 'text-slate-400' : 'text-slate-500'}
        >
          {line.slice(lastIndex)}
        </span>
      );
    }

    return tokens;
  };

  return (
    <div
      className={`overflow-x-auto rounded-lg border font-mono text-[11px] leading-5 ${
        isDark
          ? 'border-[#242935] bg-[#0B0D11]'
          : 'border-slate-200 bg-slate-50'
      }`}
    >
      <div className="min-w-max py-2">
        {lines.map((line, idx) => (
          <div key={idx} className="flex items-baseline px-3">
            <span
              className={`mr-3 w-7 shrink-0 select-none text-right text-[10px] tabular-nums ${
                isDark ? 'text-slate-600' : 'text-slate-400'
              }`}
            >
              {idx + 1}
            </span>
            <span className="whitespace-pre">{highlightJsonLine(line)}</span>
          </div>
        ))}
      </div>
    </div>
  );
};

export const ArtifactViewerModal: React.FC<ArtifactViewerModalProps> = ({
  artifact,
  isDark,
  onClose,
  onSelectProjectIds,
}) => {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setCopied(false);
  }, [artifact?.id]);

  useEffect(() => {
    if (!artifact) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown, true);
    return () => window.removeEventListener('keydown', handleKeyDown, true);
  }, [artifact, onClose]);

  if (!artifact) return null;

  const kindStyle = ARTIFACT_KIND_STYLES[artifact.kind];
  const referencedCount = artifact.projectIds?.length ?? 0;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(artifact.content);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard errors in restricted environments
    }
  };

  const handleSelectProjects = () => {
    if (artifact.projectIds && artifact.projectIds.length > 0 && onSelectProjectIds) {
      onSelectProjectIds(artifact.projectIds);
      onClose();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="artifact-viewer-title"
    >
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/60 backdrop-blur-[2px] transition-opacity"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Modal / iOS Bottom Sheet */}
      <div
        className={`relative z-10 flex w-full sm:max-w-2xl max-h-[90dvh] flex-col overflow-hidden rounded-t-2xl sm:rounded-xl border shadow-2xl pb-safe ${
          isDark
            ? 'bg-[#161920] border-[#242935] text-slate-100'
            : 'bg-white border-[#E2E8F0] text-[#0F172A]'
        }`}
      >
        {/* Mobile drag handle */}
        <div className="flex justify-center pt-2.5 pb-1 sm:hidden" aria-hidden="true">
          <div
            className={`h-1.5 w-10 rounded-full ${
              isDark ? 'bg-slate-600/80' : 'bg-slate-300'
            }`}
          />
        </div>

        {/* Header */}
        <div
          className={`flex items-start justify-between gap-3 border-b px-4 py-3.5 sm:px-5 sm:py-4 ${
            isDark ? 'border-[#242935]' : 'border-[#E2E8F0]'
          }`}
        >
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${
                  isDark ? kindStyle.badgeDark : kindStyle.badgeLight
                }`}
              >
                {renderArtifactKindIcon(artifact.kind, 'h-3 w-3')}
                <span>{kindStyle.label}</span>
              </span>
              <span
                className={`text-[11px] tabular-nums ${
                  isDark ? 'text-[#94A3B8]' : 'text-slate-500'
                }`}
              >
                {artifact.createdAt}
              </span>
            </div>
            <h2
              id="artifact-viewer-title"
              className="mt-1.5 truncate text-sm sm:text-base font-semibold"
            >
              {artifact.title}
            </h2>
            <p
              className={`mt-0.5 text-xs ${
                isDark ? 'text-[#94A3B8]' : 'text-slate-500'
              }`}
            >
              {artifact.summary}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close artifact viewer"
            className={`flex h-11 w-11 sm:h-9 sm:w-9 shrink-0 items-center justify-center rounded-lg transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
              isDark
                ? 'text-slate-400 hover:bg-white/[0.08] hover:text-slate-100'
                : 'text-slate-500 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-4 py-4 sm:px-5">
          {artifact.kind === 'diff' && (
            <DiffContentView content={artifact.content} isDark={isDark} />
          )}
          {artifact.kind === 'json' && (
            <JsonContentView content={artifact.content} isDark={isDark} />
          )}
          {(artifact.kind === 'markdown' || artifact.kind === 'report') && (
            <MarkdownContentView
              content={artifact.content}
              kind={artifact.kind}
              isDark={isDark}
            />
          )}
        </div>

        {/* Footer actions */}
        <div
          className={`flex flex-wrap items-center justify-between gap-2 border-t px-4 py-3 sm:px-5 ${
            isDark
              ? 'border-[#242935] bg-[#13161C]'
              : 'border-[#E2E8F0] bg-slate-50/80'
          }`}
        >
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleCopy}
              className={`inline-flex min-h-[44px] sm:min-h-[36px] items-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                isDark
                  ? 'border-[#242935] bg-[#161920] text-slate-200 hover:bg-white/[0.06]'
                  : 'border-[#E2E8F0] bg-white text-slate-700 hover:bg-slate-100'
              }`}
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-500" aria-hidden="true" />
                  <span className="text-emerald-500 font-semibold">Copied</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Copy Content</span>
                </>
              )}
            </button>

            {referencedCount > 0 && onSelectProjectIds && (
              <button
                type="button"
                onClick={handleSelectProjects}
                className="inline-flex min-h-[44px] sm:min-h-[36px] items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-indigo-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400"
              >
                <CheckSquare className="h-3.5 w-3.5" aria-hidden="true" />
                <span>
                  Select Referenced {referencedCount === 1 ? 'Project' : `Projects (${referencedCount})`}
                </span>
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            className={`inline-flex min-h-[44px] sm:min-h-[36px] items-center justify-center rounded-lg border px-4 py-2 text-xs font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
              isDark
                ? 'border-[#242935] bg-[#0F1115] text-slate-200 hover:bg-white/[0.06]'
                : 'border-[#E2E8F0] bg-white text-slate-700 hover:bg-slate-100'
            }`}
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
