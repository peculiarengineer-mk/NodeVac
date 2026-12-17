import React from 'react';
import {
  Bot,
  CheckCircle2,
  Eye,
  MessageSquare,
  X,
} from 'lucide-react';
import { formatBytes, type AgentProposal } from '../../types/nodevac';

export interface AgentInboxBannerProps {
  proposals: AgentProposal[];
  isDark: boolean;
  isCleaning: boolean;
  onApproveClean: (proposal: AgentProposal) => void;
  onReviewProposal: (proposal: AgentProposal) => void;
  onOpenChat: (proposal: AgentProposal) => void;
  onDismiss: (proposalId: string) => void;
}

export const AgentInboxBanner: React.FC<AgentInboxBannerProps> = ({
  proposals,
  isDark,
  isCleaning,
  onApproveClean,
  onReviewProposal,
  onOpenChat,
  onDismiss,
}) => {
  if (proposals.length === 0) {
    return null;
  }

  return (
    <section
      aria-label="Agent approval inbox"
      className="space-y-2"
    >
      {proposals.map((proposal) => (
        <div
          key={proposal.id}
          className={`relative overflow-hidden rounded-xl border px-3.5 py-3 transition-colors ${
            isDark
              ? 'bg-gradient-to-r from-amber-500/[0.08] via-[#161920] to-violet-500/[0.08] border-amber-500/30'
              : 'bg-gradient-to-r from-amber-50/90 via-white to-violet-50/70 border-amber-200/90 shadow-[0_1px_2px_rgba(15,23,42,0.04)]'
          }`}
        >
          {/* Left accent bar */}
          <div
            className="absolute inset-y-0 left-0 w-1 bg-gradient-to-b from-amber-500 to-violet-500"
            aria-hidden="true"
          />

          <div className="flex flex-col gap-2.5 pl-1.5 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
            {/* Left: Needs Approval pill, agent name, title & description */}
            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex flex-wrap items-center gap-1.5">
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] font-semibold leading-4 ${
                    isDark
                      ? 'bg-amber-500/15 border-amber-500/35 text-amber-300'
                      : 'bg-amber-100/90 border-amber-300 text-amber-900'
                  }`}
                >
                  <span
                    className="h-1.5 w-1.5 rounded-full bg-amber-500 animate-pulse motion-reduce:animate-none shrink-0"
                    aria-hidden="true"
                  />
                  <span>Needs Approval</span>
                </span>

                <span
                  className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium leading-4 ${
                    isDark
                      ? 'bg-violet-500/12 border-violet-500/30 text-violet-300'
                      : 'bg-violet-50 border-violet-200 text-violet-800'
                  }`}
                >
                  <Bot className="h-3 w-3 shrink-0" aria-hidden="true" />
                  <span>{proposal.agentName}</span>
                </span>
              </div>

              <div className="min-w-0">
                <div
                  className={`text-sm font-semibold leading-snug ${
                    isDark ? 'text-slate-100' : 'text-[#0F172A]'
                  }`}
                >
                  {proposal.title}
                </div>
                <p
                  className={`mt-0.5 text-xs leading-relaxed ${
                    isDark ? 'text-[#94A3B8]' : 'text-slate-600'
                  }`}
                >
                  {proposal.description}
                </p>
              </div>
            </div>

            {/* Right: Responsive touch-friendly action buttons */}
            <div className="flex flex-wrap items-center gap-1.5 shrink-0">
              <button
                type="button"
                disabled={isCleaning}
                onClick={() => onApproveClean(proposal)}
                className="inline-flex min-h-[44px] sm:min-h-0 items-center justify-center gap-1.5 rounded-lg bg-[#059669] px-3 py-1.5 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-[#047857] disabled:opacity-45 disabled:cursor-not-allowed focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
              >
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>Approve &amp; Clean ({formatBytes(proposal.totalBytes)})</span>
              </button>

              <button
                type="button"
                onClick={() => onReviewProposal(proposal)}
                className={`inline-flex min-h-[44px] sm:min-h-0 items-center justify-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                  isDark
                    ? 'border-[#242935] bg-[#0F1115]/80 text-slate-200 hover:bg-white/[0.06]'
                    : 'border-[#E2E8F0] bg-white text-slate-700 hover:bg-slate-100'
                }`}
              >
                <Eye className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>Review</span>
              </button>

              <button
                type="button"
                onClick={() => onOpenChat(proposal)}
                className={`inline-flex min-h-[44px] sm:min-h-0 items-center justify-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 ${
                  isDark
                    ? 'border-violet-500/35 bg-violet-500/12 text-violet-200 hover:bg-violet-500/20'
                    : 'border-violet-200 bg-violet-50 text-violet-800 hover:bg-violet-100'
                }`}
              >
                <MessageSquare className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>Ask Agent</span>
              </button>

              <button
                type="button"
                onClick={() => onDismiss(proposal.id)}
                aria-label={`Dismiss ${proposal.title}`}
                title="Dismiss proposal"
                className={`inline-flex min-h-[44px] min-w-[44px] sm:min-h-0 sm:min-w-0 items-center justify-center gap-1 rounded-lg px-2 py-1.5 text-xs font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                  isDark
                    ? 'text-slate-400 hover:bg-white/[0.06] hover:text-slate-200'
                    : 'text-slate-500 hover:bg-slate-100 hover:text-slate-800'
                }`}
              >
                <X className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span className="sr-only sm:not-sr-only">Dismiss</span>
              </button>
            </div>
          </div>
        </div>
      ))}
    </section>
  );
};
