import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowUpRight,
  Bot,
  CheckCircle2,
  Eye,
  FileStack,
  Layers,
  ListChecks,
  MessageSquare,
  Send,
  ShieldAlert,
  Sparkles,
  Terminal,
  Trash2,
  X,
} from 'lucide-react';
import {
  formatBytes,
  formatDisplayPath,
  getRestoreCommand,
  type AgentProvider,
  type ProjectItem,
} from '../../types/nodevac';
import {
  ARTIFACT_KIND_STYLES,
  ArtifactViewerModal,
  renderArtifactKindIcon,
  type AgentArtifact,
} from './ArtifactViewerModal';

export interface AgentConversationDrawerProps {
  open: boolean;
  isDark: boolean;
  agentProvider: AgentProvider;
  projects: ProjectItem[];
  selectedIds: Set<string>;
  protectedIds: string[];
  initialPrompt?: string | null;
  onClose: () => void;
  onApproveSelectIds: (ids: string[]) => void;
  onApproveCleanIds: (ids: string[]) => void;
  onOpenInHerdr?: (path: string) => void;
}

type DrawerTab = 'conversation' | 'artifacts';
type MessageRole = 'user' | 'agent' | 'tool' | 'approval' | 'success' | 'error';

interface ConversationMessage {
  id: string;
  role: MessageRole;
  text: string;
  timestamp: string;
  command?: string;
  detail?: string;
  artifact?: AgentArtifact;
  approvalProjectIds?: string[];
  approvalTotalBytes?: number;
  approvalResolved?: 'cleaned' | 'reviewed';
  herdrPath?: string;
}

const PROVIDER_META: Record<
  AgentProvider,
  {
    label: string;
    pillDark: string;
    pillLight: string;
    dot: string;
  }
> = {
  herdr: {
    label: 'Herdr',
    pillDark: 'bg-violet-500/15 text-violet-300 border-violet-500/30',
    pillLight: 'bg-violet-50 text-violet-700 border-violet-200',
    dot: 'bg-violet-500',
  },
  claude: {
    label: 'Claude Code',
    pillDark: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
    pillLight: 'bg-amber-50 text-amber-800 border-amber-200',
    dot: 'bg-amber-500',
  },
  codex: {
    label: 'Codex',
    pillDark: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
    pillLight: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    dot: 'bg-emerald-500',
  },
  custom: {
    label: 'Custom',
    pillDark: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
    pillLight: 'bg-sky-50 text-sky-800 border-sky-200',
    dot: 'bg-sky-500',
  },
};

const QUICK_PROMPTS = [
  'Audit idle worktrees',
  'Draft cleanup plan',
  'Show largest repos',
  'Export JSON report',
] as const;

function nowLabel(): string {
  return new Date().toLocaleTimeString(undefined, {
    hour: '2-digit',
    minute: '2-digit',
  });
}

function makeId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

function getCleanableCandidates(
  projects: ProjectItem[],
  protectedSet: Set<string>
): ProjectItem[] {
  return projects
    .filter(
      (p) =>
        !p.agentActive &&
        !protectedSet.has(p.id) &&
        (p.ageDays >= 30 || Boolean(p.isWorktree))
    )
    .sort((a, b) => b.sizeBytes - a.sizeBytes);
}

function buildDiskAuditArtifact(
  projects: ProjectItem[],
  protectedSet: Set<string>,
  timestamp: string
): AgentArtifact {
  const totalBytes = projects.reduce((sum, p) => sum + p.sizeBytes, 0);
  const activeAgents = projects.filter((p) => p.agentActive);
  const worktrees = projects.filter((p) => p.isWorktree);
  const idleWorktrees = worktrees.filter(
    (p) => !p.agentActive && !protectedSet.has(p.id)
  );
  const staleProjects = projects.filter(
    (p) => p.ageDays >= 30 && !p.agentActive && !protectedSet.has(p.id)
  );
  const candidates = getCleanableCandidates(projects, protectedSet);
  const reclaimableBytes = candidates.reduce((sum, p) => sum + p.sizeBytes, 0);
  const topProjects = [...projects]
    .sort((a, b) => b.sizeBytes - a.sizeBytes)
    .slice(0, 6);

  const lines: string[] = [
    '# NodeVac Disk Audit Report',
    '',
    `Scanned **${projects.length}** ${projects.length === 1 ? 'project' : 'projects'} totaling **${formatBytes(totalBytes)}** across local workspaces.`,
    '',
    '## Summary',
    `- **Total node_modules footprint**: \`${formatBytes(totalBytes)}\``,
    `- **Safe reclaimable space**: \`${formatBytes(reclaimableBytes)}\` across **${candidates.length}** idle/stale ${candidates.length === 1 ? 'project' : 'projects'}`,
    `- **Active agent workspaces**: **${activeAgents.length}** (automatically excluded from cleanup)`,
    `- **Git worktrees detected**: **${worktrees.length}** (${idleWorktrees.length} idle, ${worktrees.length - idleWorktrees.length} active/protected)`,
    `- **Protected projects**: **${projects.filter((p) => protectedSet.has(p.id)).length}**`,
    '',
  ];

  if (activeAgents.length > 0) {
    lines.push(
      `> [!WARNING] ${activeAgents.length} ${activeAgents.length === 1 ? 'workspace has' : 'workspaces have'} an active coding agent (${activeAgents.map((p) => `\`${p.name}\``).join(', ')}). Keep their dependencies untouched until tasks complete.`,
      ''
    );
  }

  if (topProjects.length > 0) {
    lines.push('## Largest Workspaces');
    topProjects.forEach((p, index) => {
      const flags: string[] = [];
      if (p.agentActive) flags.push(`active: ${p.agentName || 'agent'}`);
      if (p.isWorktree) flags.push('worktree');
      if (protectedSet.has(p.id)) flags.push('protected');
      if (!p.hasLockfile) flags.push('no lockfile');
      const flagText = flags.length > 0 ? ` — _${flags.join(', ')}_` : '';
      lines.push(
        `${index + 1}. **${p.name}** (\`${formatBytes(p.sizeBytes)}\`, ${p.ageDays}d old) · restore: \`${getRestoreCommand(p.packageManager)}\`${flagText}`
      );
    });
    lines.push('');
  }

  if (staleProjects.length > 0 || idleWorktrees.length > 0) {
    lines.push(
      `> [!TIP] Move idle/stale \`node_modules\` to OS Trash to reclaim **${formatBytes(reclaimableBytes)}** while preserving instant lockfile restores.`
    );
  } else {
    lines.push(
      '> [!TIP] All scanned workspaces are active, protected, or recently used. No immediate cleanup required.'
    );
  }

  return {
    id: makeId('art-audit'),
    title: 'disk-audit.md',
    kind: 'report',
    summary: `${projects.length} projects · ${formatBytes(totalBytes)} total · ${formatBytes(reclaimableBytes)} reclaimable`,
    content: lines.join('\n'),
    createdAt: timestamp,
    projectIds: candidates.map((p) => p.id),
  };
}

function buildCleanupPlanArtifact(
  candidates: ProjectItem[],
  timestamp: string
): AgentArtifact {
  const totalBytes = candidates.reduce((sum, p) => sum + p.sizeBytes, 0);
  const diffLines: string[] = [
    'diff --git a/workspace/node_modules b/workspace/node_modules',
    '--- a/workspace/node_modules (current disk state)',
    '+++ b/workspace/node_modules (after NodeVac Trash cleanup)',
    `@@ -1,${candidates.length} +1,${candidates.length} @@ reclaim ${formatBytes(totalBytes)} across ${candidates.length} targets`,
  ];

  candidates.forEach((p) => {
    const reason = p.isWorktree ? 'idle worktree' : `${p.ageDays}d stale`;
    const lockTag = p.hasLockfile ? p.packageManager : 'no-lockfile';
    diffLines.push(
      `- trash ${formatDisplayPath(p.nodeModulesPath)}  # -${formatBytes(p.sizeBytes)} (${reason}, ${lockTag})`
    );
    diffLines.push(
      `+ restore (${p.name}): cd ${formatDisplayPath(p.projectPath)} && ${getRestoreCommand(p.packageManager)}`
    );
  });

  return {
    id: makeId('art-diff'),
    title: 'cleanup-plan.diff',
    kind: 'diff',
    summary: `${candidates.length} ${candidates.length === 1 ? 'target' : 'targets'} · ${formatBytes(totalBytes)} reclaimable via OS Trash`,
    content: diffLines.join('\n'),
    createdAt: timestamp,
    projectIds: candidates.map((p) => p.id),
  };
}

function buildWorktreeAuditArtifact(
  projects: ProjectItem[],
  protectedSet: Set<string>,
  timestamp: string
): AgentArtifact {
  const worktrees = projects.filter((p) => p.isWorktree);
  const idle = worktrees.filter((p) => !p.agentActive && !protectedSet.has(p.id));
  const active = worktrees.filter((p) => p.agentActive);
  const protectedWt = worktrees.filter(
    (p) => !p.agentActive && protectedSet.has(p.id)
  );
  const idleBytes = idle.reduce((sum, p) => sum + p.sizeBytes, 0);

  const lines: string[] = [
    '# Git Worktree Audit',
    '',
    `Found **${worktrees.length}** git ${worktrees.length === 1 ? 'worktree' : 'worktrees'} across scanned repositories.`,
    '',
    `- **Idle & cleanable**: **${idle.length}** (\`${formatBytes(idleBytes)}\`)`,
    `- **Active agent worktrees**: **${active.length}**`,
    `- **Protected worktrees**: **${protectedWt.length}**`,
    '',
  ];

  if (idle.length > 0) {
    lines.push('## Idle Worktrees Ready to Clean');
    idle.forEach((p) => {
      const branch = p.gitBranch ? ` on \`${p.gitBranch}\`` : '';
      lines.push(
        `- **${p.name}**${branch} — \`${formatBytes(p.sizeBytes)}\` (${p.ageDays}d old) · \`${getRestoreCommand(p.packageManager)}\``
      );
    });
    lines.push('');
  }

  if (active.length > 0) {
    lines.push('## Active Worktrees (Skipped)');
    active.forEach((p) => {
      lines.push(
        `- **${p.name}** — active **${p.agentName || 'Agent'}** session (\`${formatBytes(p.sizeBytes)}\`)`
      );
    });
    lines.push('');
  }

  if (worktrees.length === 0) {
    lines.push(
      '> [!NOTE] No git worktrees were detected in the current scan root.'
    );
  }

  return {
    id: makeId('art-wt'),
    title: 'worktree-audit.md',
    kind: 'report',
    summary: `${worktrees.length} worktrees · ${idle.length} idle (${formatBytes(idleBytes)})`,
    content: lines.join('\n'),
    createdAt: timestamp,
    projectIds: idle.map((p) => p.id),
  };
}

function buildLargestReposArtifact(
  projects: ProjectItem[],
  protectedSet: Set<string>,
  timestamp: string
): AgentArtifact {
  const sorted = [...projects].sort((a, b) => b.sizeBytes - a.sizeBytes).slice(0, 10);
  const topTotal = sorted.reduce((sum, p) => sum + p.sizeBytes, 0);

  const lines: string[] = [
    '# Largest Repositories by node_modules Size',
    '',
    `Top **${sorted.length}** ${sorted.length === 1 ? 'repository accounts' : 'repositories account'} for **${formatBytes(topTotal)}**.`,
    '',
  ];

  sorted.forEach((p, idx) => {
    const status = p.agentActive
      ? `active (${p.agentName || 'agent'})`
      : protectedSet.has(p.id)
        ? 'protected'
        : p.isWorktree
          ? 'idle worktree'
          : `${p.ageDays}d old`;
    lines.push(
      `${idx + 1}. **${p.name}** — \`${formatBytes(p.sizeBytes)}\` (${p.fileCount.toLocaleString()} files) · ${status} · restore: \`${getRestoreCommand(p.packageManager)}\``
    );
  });

  if (sorted.length === 0) {
    lines.push('> [!NOTE] No projects available yet. Run a scan to inspect sizes.');
  }

  return {
    id: makeId('art-largest'),
    title: 'largest-repos.md',
    kind: 'markdown',
    summary: `Top ${sorted.length} repos totaling ${formatBytes(topTotal)}`,
    content: lines.join('\n'),
    createdAt: timestamp,
    projectIds: sorted
      .filter((p) => !p.agentActive && !protectedSet.has(p.id))
      .map((p) => p.id),
  };
}

function buildJsonReportArtifact(
  projects: ProjectItem[],
  selectedIds: Set<string>,
  protectedSet: Set<string>,
  provider: AgentProvider,
  timestamp: string
): AgentArtifact {
  const totalBytes = projects.reduce((sum, p) => sum + p.sizeBytes, 0);
  const candidates = getCleanableCandidates(projects, protectedSet);
  const payload = {
    generatedAt: new Date().toISOString(),
    provider,
    summary: {
      projectCount: projects.length,
      totalBytes,
      totalFormatted: formatBytes(totalBytes),
      selectedCount: selectedIds.size,
      protectedCount: projects.filter((p) => protectedSet.has(p.id)).length,
      activeAgentCount: projects.filter((p) => p.agentActive).length,
      worktreeCount: projects.filter((p) => p.isWorktree).length,
      reclaimableCount: candidates.length,
      reclaimableBytes: candidates.reduce((sum, p) => sum + p.sizeBytes, 0),
    },
    projects: projects.map((p) => ({
      id: p.id,
      name: p.name,
      path: formatDisplayPath(p.projectPath),
      sizeBytes: p.sizeBytes,
      ageDays: p.ageDays,
      packageManager: p.packageManager,
      hasLockfile: p.hasLockfile,
      isWorktree: Boolean(p.isWorktree),
      agentActive: Boolean(p.agentActive),
      protected: protectedSet.has(p.id),
      selected: selectedIds.has(p.id),
      restoreCommand: getRestoreCommand(p.packageManager),
    })),
  };

  return {
    id: makeId('art-json'),
    title: 'nodevac-report.json',
    kind: 'json',
    summary: `Structured telemetry for ${projects.length} projects (${formatBytes(totalBytes)})`,
    content: JSON.stringify(payload, null, 2),
    createdAt: timestamp,
    projectIds: candidates.map((p) => p.id),
  };
}

function buildSeedMessages(
  projects: ProjectItem[],
  protectedIds: string[]
): ConversationMessage[] {
  const ts = nowLabel();
  const protectedSet = new Set(protectedIds);
  const totalBytes = projects.reduce((sum, p) => sum + p.sizeBytes, 0);
  const activeCount = projects.filter((p) => p.agentActive).length;
  const worktreeCount = projects.filter((p) => p.isWorktree).length;
  const candidates = getCleanableCandidates(projects, protectedSet);
  const reclaimableBytes = candidates.reduce((sum, p) => sum + p.sizeBytes, 0);

  if (projects.length === 0) {
    return [
      {
        id: makeId('msg-tool'),
        role: 'tool',
        command: 'scan_projects --worktrees --check-lockfiles',
        text: '0 projects indexed in current workspace',
        timestamp: ts,
      },
      {
        id: makeId('msg-agent'),
        role: 'agent',
        text: 'No node_modules directories are loaded yet. Run a scan in NodeVac and I will audit disk usage, detect idle worktrees, and draft a safe cleanup diff.',
        timestamp: ts,
      },
    ];
  }

  const auditArtifact = buildDiskAuditArtifact(projects, protectedSet, ts);

  const seeded: ConversationMessage[] = [
    {
      id: makeId('msg-tool'),
      role: 'tool',
      command: 'scan_projects --worktrees --check-lockfiles',
      text: `${projects.length} projects (${formatBytes(totalBytes)}) · ${worktreeCount} worktrees · ${activeCount} active agents`,
      timestamp: ts,
    },
    {
      id: makeId('msg-agent'),
      role: 'agent',
      text: `Audited ${projects.length} projects using ${formatBytes(totalBytes)}. ${
        candidates.length > 0
          ? `Found ${candidates.length} idle or stale ${candidates.length === 1 ? 'target' : 'targets'} (${formatBytes(reclaimableBytes)}) safe to move to OS Trash.`
          : 'All workspaces are either active, protected, or recently modified.'
      }`,
      artifact: auditArtifact,
      timestamp: ts,
    },
  ];

  if (candidates.length > 0) {
    const planArtifact = buildCleanupPlanArtifact(candidates, ts);
    seeded.push({
      id: makeId('msg-approval'),
      role: 'approval',
      text: `Ready to reclaim ${formatBytes(reclaimableBytes)} from ${candidates.length} idle/stale ${
        candidates.length === 1 ? 'workspace' : 'workspaces'
      }. Active agent sessions and protected projects are excluded.`,
      detail: candidates
        .slice(0, 4)
        .map((p) => `${p.name} (${formatBytes(p.sizeBytes)})`)
        .join(' · '),
      artifact: planArtifact,
      approvalProjectIds: candidates.map((p) => p.id),
      approvalTotalBytes: reclaimableBytes,
      herdrPath: candidates[0]?.projectPath,
      timestamp: ts,
    });
  } else {
    seeded.push({
      id: makeId('msg-success'),
      role: 'success',
      text: 'Workspace hygiene looks great — no stale projects or idle worktrees require cleanup right now.',
      timestamp: ts,
    });
  }

  return seeded;
}

export const AgentConversationDrawer: React.FC<AgentConversationDrawerProps> = ({
  open,
  isDark,
  agentProvider,
  projects,
  selectedIds,
  protectedIds,
  initialPrompt,
  onClose,
  onApproveSelectIds,
  onApproveCleanIds,
  onOpenInHerdr,
}) => {
  const [activeTab, setActiveTab] = useState<DrawerTab>('conversation');
  const [messages, setMessages] = useState<ConversationMessage[]>(() =>
    buildSeedMessages(projects, protectedIds)
  );
  const [draft, setDraft] = useState('');
  const [activeArtifact, setActiveArtifact] = useState<AgentArtifact | null>(null);

  const hasUserInteractedRef = useRef(false);
  const lastInitialPromptRef = useRef<string | null>(null);
  const scrollEndRef = useRef<HTMLDivElement>(null);

  const providerMeta = PROVIDER_META[agentProvider];
  const protectedSet = useMemo(() => new Set(protectedIds), [protectedIds]);

  const projectSignature = useMemo(
    () =>
      `${projects.length}:${projects.reduce((sum, p) => sum + p.sizeBytes, 0)}:${protectedIds.join(',')}`,
    [projects, protectedIds]
  );

  // Keep seeded conversation synced with scanned projects until the user chats
  useEffect(() => {
    if (!hasUserInteractedRef.current) {
      setMessages(buildSeedMessages(projects, protectedIds));
    }
  }, [projectSignature, projects, protectedIds]);

  // Reset handled initialPrompt when drawer closes so reopening with a prompt works again
  useEffect(() => {
    if (!open) {
      lastInitialPromptRef.current = null;
    }
  }, [open]);

  // Escape closes drawer only when ArtifactViewerModal is closed
  useEffect(() => {
    if (!open || activeArtifact) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, activeArtifact, onClose]);

  const allArtifacts = useMemo(() => {
    const items: AgentArtifact[] = [];
    for (const msg of messages) {
      if (msg.artifact) {
        items.push(msg.artifact);
      }
    }
    return items;
  }, [messages]);

  const scrollToBottom = useCallback(() => {
    window.requestAnimationFrame(() => {
      scrollEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
    });
  }, []);

  const submitPrompt = useCallback(
    (rawPrompt: string) => {
      const prompt = rawPrompt.trim();
      if (!prompt) return;

      hasUserInteractedRef.current = true;
      setActiveTab('conversation');
      const ts = nowLabel();
      const lower = prompt.toLowerCase();

      const newMessages: ConversationMessage[] = [
        {
          id: makeId('msg-user'),
          role: 'user',
          text: prompt,
          timestamp: ts,
        },
      ];

      if (lower.includes('json') || lower.includes('export')) {
        const artifact = buildJsonReportArtifact(
          projects,
          selectedIds,
          protectedSet,
          agentProvider,
          ts
        );
        newMessages.push(
          {
            id: makeId('msg-tool'),
            role: 'tool',
            command: 'export_telemetry --format=json',
            text: `Serialized ${projects.length} project records`,
            timestamp: ts,
          },
          {
            id: makeId('msg-agent'),
            role: 'agent',
            text: `Generated a structured JSON report covering ${projects.length} projects, lockfile verification, and reclaimable totals.`,
            artifact,
            timestamp: ts,
          }
        );
      } else if (lower.includes('worktree')) {
        const idleWorktrees = projects.filter(
          (p) => p.isWorktree && !p.agentActive && !protectedSet.has(p.id)
        );
        const idleBytes = idleWorktrees.reduce((sum, p) => sum + p.sizeBytes, 0);
        const artifact = buildWorktreeAuditArtifact(projects, protectedSet, ts);

        newMessages.push(
          {
            id: makeId('msg-tool'),
            role: 'tool',
            command: 'git worktree list --porcelain | check_agents',
            text: `${projects.filter((p) => p.isWorktree).length} worktrees checked · ${idleWorktrees.length} idle`,
            timestamp: ts,
          },
          {
            id: makeId('msg-agent'),
            role: 'agent',
            text:
              idleWorktrees.length > 0
                ? `Detected ${idleWorktrees.length} idle ${idleWorktrees.length === 1 ? 'worktree' : 'worktrees'} holding ${formatBytes(idleBytes)} in node_modules.`
                : 'No idle worktrees found — every detected worktree is either actively used by an agent or protected.',
            artifact,
            timestamp: ts,
          }
        );

        if (idleWorktrees.length > 0) {
          newMessages.push({
            id: makeId('msg-approval'),
            role: 'approval',
            text: `Approve moving ${idleWorktrees.length} idle worktree node_modules (${formatBytes(idleBytes)}) to Trash?`,
            detail: idleWorktrees
              .slice(0, 4)
              .map((p) => `${p.name} (${formatBytes(p.sizeBytes)})`)
              .join(' · '),
            approvalProjectIds: idleWorktrees.map((p) => p.id),
            approvalTotalBytes: idleBytes,
            herdrPath: idleWorktrees[0]?.projectPath,
            timestamp: ts,
          });
        }
      } else if (
        lower.includes('cleanup') ||
        lower.includes('plan') ||
        lower.includes('diff') ||
        lower.includes('clean')
      ) {
        const candidates = getCleanableCandidates(projects, protectedSet);
        const totalBytes = candidates.reduce((sum, p) => sum + p.sizeBytes, 0);

        newMessages.push({
          id: makeId('msg-tool'),
          role: 'tool',
          command: 'plan_cleanup --exclude-active --exclude-protected',
          text: `${candidates.length} candidates · ${formatBytes(totalBytes)} reclaimable`,
          timestamp: ts,
        });

        if (candidates.length > 0) {
          const artifact = buildCleanupPlanArtifact(candidates, ts);
          newMessages.push({
            id: makeId('msg-approval'),
            role: 'approval',
            text: `Drafted a reversible cleanup plan for ${candidates.length} ${candidates.length === 1 ? 'project' : 'projects'} (${formatBytes(totalBytes)}).`,
            detail: candidates
              .slice(0, 4)
              .map((p) => `${p.name} (${formatBytes(p.sizeBytes)})`)
              .join(' · '),
            artifact,
            approvalProjectIds: candidates.map((p) => p.id),
            approvalTotalBytes: totalBytes,
            herdrPath: candidates[0]?.projectPath,
            timestamp: ts,
          });
        } else {
          newMessages.push({
            id: makeId('msg-error'),
            role: 'error',
            text: 'No eligible cleanup candidates found. All projects are either recently active, protected, or running an agent session.',
            timestamp: ts,
          });
        }
      } else if (
        lower.includes('largest') ||
        lower.includes('biggest') ||
        lower.includes('heavy') ||
        lower.includes('size')
      ) {
        const artifact = buildLargestReposArtifact(projects, protectedSet, ts);
        const top = [...projects].sort((a, b) => b.sizeBytes - a.sizeBytes)[0];
        newMessages.push(
          {
            id: makeId('msg-tool'),
            role: 'tool',
            command: 'rank_projects --sort=size_desc --limit=10',
            text: top
              ? `Largest: ${top.name} (${formatBytes(top.sizeBytes)})`
              : 'No projects scanned',
            timestamp: ts,
          },
          {
            id: makeId('msg-agent'),
            role: 'agent',
            text: top
              ? `Ranked your largest node_modules folders. ${top.name} leads at ${formatBytes(top.sizeBytes)} (${top.fileCount.toLocaleString()} files).`
              : 'No projects are loaded yet to rank by size.',
            artifact,
            timestamp: ts,
          }
        );
      } else {
        // Check if prompt references a specific project by name
        const matchedProject = projects.find((p) =>
          lower.includes(p.name.toLowerCase())
        );

        if (matchedProject) {
          const restoreCmd = getRestoreCommand(matchedProject.packageManager);
          const isProtected = protectedSet.has(matchedProject.id);
          const inspectArtifact: AgentArtifact = {
            id: makeId('art-inspect'),
            title: `${matchedProject.name}-audit.md`,
            kind: 'markdown',
            summary: `${formatBytes(matchedProject.sizeBytes)} · ${matchedProject.ageDays}d old · ${restoreCmd}`,
            content: [
              `# Project Inspection: ${matchedProject.name}`,
              '',
              `- **Path**: \`${formatDisplayPath(matchedProject.projectPath)}\``,
              `- **node_modules size**: \`${formatBytes(matchedProject.sizeBytes)}\` (${matchedProject.fileCount.toLocaleString()} files)`,
              `- **Age**: ${matchedProject.ageDays} days`,
              `- **Package manager**: \`${matchedProject.packageManager}\` (${matchedProject.hasLockfile ? 'lockfile verified' : 'no lockfile detected'})`,
              `- **Restore command**: \`${restoreCmd}\``,
              matchedProject.gitBranch ? `- **Git branch**: \`${matchedProject.gitBranch}\`` : '',
              matchedProject.isWorktree ? '- **Workspace type**: Git worktree' : '',
              '',
              matchedProject.agentActive
                ? `> [!WARNING] Active **${matchedProject.agentName || 'Agent'}** session detected. Do not delete dependencies while it is running.`
                : isProtected
                  ? '> [!NOTE] This project is marked as protected in NodeVac settings.'
                  : `> [!TIP] Safe to move to Trash and restore later with \`${restoreCmd}\`.`,
            ]
              .filter(Boolean)
              .join('\n'),
            createdAt: ts,
            projectIds:
              !matchedProject.agentActive && !isProtected
                ? [matchedProject.id]
                : undefined,
          };

          newMessages.push(
            {
              id: makeId('msg-tool'),
              role: 'tool',
              command: `inspect_project "${matchedProject.name}" --check-lockfile`,
              text: `${formatBytes(matchedProject.sizeBytes)} · ${matchedProject.hasLockfile ? 'lockfile ok' : 'no lockfile'}`,
              timestamp: ts,
            },
            {
              id: makeId('msg-agent'),
              role: 'agent',
              text: `${matchedProject.name} uses ${formatBytes(matchedProject.sizeBytes)} and can be restored with \`${restoreCmd}\`. ${
                matchedProject.agentActive
                  ? 'An agent is currently active in this workspace, so cleanup is paused.'
                  : isProtected
                    ? 'This workspace is protected from automatic cleanup.'
                    : 'It is safe to clean whenever you are ready.'
              }`,
              artifact: inspectArtifact,
              herdrPath: matchedProject.projectPath,
              timestamp: ts,
            }
          );

          if (!matchedProject.agentActive && !isProtected) {
            newMessages.push({
              id: makeId('msg-approval'),
              role: 'approval',
              text: `Clean ${matchedProject.name} (${formatBytes(matchedProject.sizeBytes)}) or select it in the project list?`,
              approvalProjectIds: [matchedProject.id],
              approvalTotalBytes: matchedProject.sizeBytes,
              herdrPath: matchedProject.projectPath,
              timestamp: ts,
            });
          }
        } else {
          const auditArtifact = buildDiskAuditArtifact(projects, protectedSet, ts);
          newMessages.push(
            {
              id: makeId('msg-tool'),
              role: 'tool',
              command: 'analyze_workspace --summary',
              text: `${projects.length} projects inspected`,
              timestamp: ts,
            },
            {
              id: makeId('msg-agent'),
              role: 'agent',
              text: `Analyzed your ${projects.length} scanned ${projects.length === 1 ? 'project' : 'projects'} for "${prompt}". Open the attached report for the full breakdown, or ask for a cleanup diff or JSON export.`,
              artifact: auditArtifact,
              timestamp: ts,
            }
          );
        }
      }

      setMessages((prev) => [...prev, ...newMessages]);
      scrollToBottom();
    },
    [agentProvider, projects, protectedSet, scrollToBottom, selectedIds]
  );

  // Auto-submit initialPrompt when opened with one
  useEffect(() => {
    if (!open || !initialPrompt) return;
    if (lastInitialPromptRef.current === initialPrompt) return;
    lastInitialPromptRef.current = initialPrompt;
    submitPrompt(initialPrompt);
  }, [open, initialPrompt, submitPrompt]);

  const handleApproveClean = (msgId: string, ids: string[], totalBytes: number) => {
    onApproveCleanIds(ids);
    const ts = nowLabel();
    setMessages((prev) => [
      ...prev.map((m) =>
        m.id === msgId ? { ...m, approvalResolved: 'cleaned' as const } : m
      ),
      {
        id: makeId('msg-success'),
        role: 'success',
        text: `Approved cleanup for ${ids.length} ${ids.length === 1 ? 'project' : 'projects'} (${formatBytes(totalBytes)}). Moving node_modules to Trash.`,
        timestamp: ts,
      },
    ]);
    scrollToBottom();
  };

  const handleApproveReview = (msgId: string, ids: string[]) => {
    onApproveSelectIds(ids);
    const ts = nowLabel();
    setMessages((prev) => [
      ...prev.map((m) =>
        m.id === msgId ? { ...m, approvalResolved: 'reviewed' as const } : m
      ),
      {
        id: makeId('msg-success'),
        role: 'success',
        text: `Selected ${ids.length} ${ids.length === 1 ? 'project' : 'projects'} in the main list for review.`,
        timestamp: ts,
      },
    ]);
    scrollToBottom();
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.trim()) return;
    const text = draft;
    setDraft('');
    submitPrompt(text);
  };

  if (!open) return null;

  return (
    <>
      <div
        className="fixed inset-0 z-40 flex items-end sm:items-stretch sm:justify-end"
        role="dialog"
        aria-modal="true"
        aria-labelledby="agent-drawer-title"
      >
        {/* Backdrop */}
        <div
          className="fixed inset-0 bg-black/45 backdrop-blur-[1px] transition-opacity"
          onClick={onClose}
          aria-hidden="true"
        />

        {/* Drawer / iOS Bottom Sheet */}
        <aside
          className={`relative z-10 flex w-full sm:max-w-lg max-h-[92dvh] sm:max-h-full sm:h-full flex-col overflow-hidden rounded-t-2xl sm:rounded-none border-t sm:border-t-0 sm:border-l shadow-2xl ${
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
            className={`flex items-center justify-between gap-3 border-b px-4 py-3 sm:px-5 sm:py-3.5 ${
              isDark ? 'border-[#242935]' : 'border-[#E2E8F0]'
            }`}
          >
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <div
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${
                    isDark
                      ? 'bg-indigo-500/15 text-indigo-300'
                      : 'bg-indigo-50 text-indigo-600'
                  }`}
                >
                  <Sparkles className="h-4 w-4" aria-hidden="true" />
                </div>
                <h2
                  id="agent-drawer-title"
                  className="truncate text-sm sm:text-base font-semibold"
                >
                  Agent Workspace
                </h2>
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
                    isDark ? providerMeta.pillDark : providerMeta.pillLight
                  }`}
                >
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${providerMeta.dot}`}
                    aria-hidden="true"
                  />
                  <span>{providerMeta.label}</span>
                </span>
              </div>
              <p
                className={`mt-0.5 text-[11px] truncate ${
                  isDark ? 'text-[#94A3B8]' : 'text-slate-500'
                }`}
              >
                {projects.length} {projects.length === 1 ? 'project' : 'projects'} indexed
                {selectedIds.size > 0 ? ` · ${selectedIds.size} selected` : ''}
                {protectedIds.length > 0 ? ` · ${protectedIds.length} protected` : ''}
              </p>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close agent drawer"
              className={`flex h-11 w-11 sm:h-9 sm:w-9 shrink-0 items-center justify-center rounded-lg transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                isDark
                  ? 'text-slate-400 hover:bg-white/[0.08] hover:text-slate-100'
                  : 'text-slate-500 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          {/* Top Tabs: Conversation | Artifacts · N */}
          <div
            className={`grid grid-cols-2 gap-1.5 border-b px-4 py-2 sm:px-5 ${
              isDark
                ? 'border-[#242935] bg-[#13161C]'
                : 'border-[#E2E8F0] bg-slate-50/70'
            }`}
            role="tablist"
            aria-label="Agent workspace views"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'conversation'}
              onClick={() => setActiveTab('conversation')}
              className={`inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                activeTab === 'conversation'
                  ? isDark
                    ? 'bg-indigo-500/20 text-indigo-200 border border-indigo-500/35'
                    : 'bg-white text-indigo-700 border border-indigo-200 shadow-sm'
                  : isDark
                    ? 'text-slate-400 hover:bg-white/[0.05] hover:text-slate-200'
                    : 'text-slate-600 hover:bg-slate-200/60 hover:text-slate-900'
              }`}
            >
              <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Conversation</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'artifacts'}
              onClick={() => setActiveTab('artifacts')}
              className={`inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                activeTab === 'artifacts'
                  ? isDark
                    ? 'bg-indigo-500/20 text-indigo-200 border border-indigo-500/35'
                    : 'bg-white text-indigo-700 border border-indigo-200 shadow-sm'
                  : isDark
                    ? 'text-slate-400 hover:bg-white/[0.05] hover:text-slate-200'
                    : 'text-slate-600 hover:bg-slate-200/60 hover:text-slate-900'
              }`}
            >
              <Layers className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Artifacts · {allArtifacts.length}</span>
            </button>
          </div>

          {/* Tab Body */}
          {activeTab === 'conversation' ? (
            <div className="flex-1 overflow-y-auto px-4 py-4 sm:px-5 space-y-3.5">
              {messages.map((msg) => {
                if (msg.role === 'user') {
                  return (
                    <div key={msg.id} className="flex justify-end">
                      <div className="max-w-[85%] rounded-2xl rounded-br-md bg-indigo-600 px-3.5 py-2.5 text-xs leading-relaxed text-white shadow-sm">
                        <p className="whitespace-pre-wrap break-words">{msg.text}</p>
                        <div className="mt-1 text-right text-[10px] text-indigo-200 tabular-nums">
                          {msg.timestamp}
                        </div>
                      </div>
                    </div>
                  );
                }

                if (msg.role === 'tool') {
                  return (
                    <div key={msg.id} className="flex items-start">
                      <div
                        className={`inline-flex max-w-full flex-wrap items-center gap-2 rounded-lg border px-3 py-1.5 font-mono text-[11px] ${
                          isDark
                            ? 'border-cyan-500/30 bg-cyan-500/10 text-cyan-200'
                            : 'border-sky-200 bg-sky-50 text-sky-900'
                        }`}
                      >
                        <Terminal
                          className={`h-3.5 w-3.5 shrink-0 ${
                            isDark ? 'text-cyan-400' : 'text-sky-600'
                          }`}
                          aria-hidden="true"
                        />
                        {msg.command && (
                          <code className="font-semibold break-all">{msg.command}</code>
                        )}
                        <span
                          className={`text-[10px] ${
                            isDark ? 'text-cyan-300/80' : 'text-sky-700'
                          }`}
                        >
                          — {msg.text}
                        </span>
                      </div>
                    </div>
                  );
                }

                if (msg.role === 'success') {
                  return (
                    <div
                      key={msg.id}
                      className={`flex items-start gap-2.5 rounded-xl border px-3.5 py-3 text-xs leading-relaxed ${
                        isDark
                          ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-200'
                          : 'border-emerald-200 bg-emerald-50 text-emerald-900'
                      }`}
                    >
                      <CheckCircle2
                        className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500"
                        aria-hidden="true"
                      />
                      <div className="min-w-0 flex-1">
                        <p>{msg.text}</p>
                        <span
                          className={`mt-1 block text-[10px] tabular-nums ${
                            isDark ? 'text-emerald-300/70' : 'text-emerald-700/80'
                          }`}
                        >
                          {msg.timestamp}
                        </span>
                      </div>
                    </div>
                  );
                }

                if (msg.role === 'error') {
                  return (
                    <div
                      key={msg.id}
                      className={`flex items-start gap-2.5 rounded-xl border px-3.5 py-3 text-xs leading-relaxed ${
                        isDark
                          ? 'border-rose-500/35 bg-rose-500/10 text-rose-200'
                          : 'border-rose-200 bg-rose-50 text-rose-900'
                      }`}
                    >
                      <AlertCircle
                        className="mt-0.5 h-4 w-4 shrink-0 text-rose-500"
                        aria-hidden="true"
                      />
                      <div className="min-w-0 flex-1">
                        <p>{msg.text}</p>
                        <span
                          className={`mt-1 block text-[10px] tabular-nums ${
                            isDark ? 'text-rose-300/70' : 'text-rose-700/80'
                          }`}
                        >
                          {msg.timestamp}
                        </span>
                      </div>
                    </div>
                  );
                }

                if (msg.role === 'approval') {
                  const ids = msg.approvalProjectIds ?? [];
                  const totalBytes = msg.approvalTotalBytes ?? 0;

                  return (
                    <div
                      key={msg.id}
                      className={`rounded-xl border-2 p-3.5 text-xs shadow-sm ${
                        isDark
                          ? 'border-amber-500/40 bg-amber-500/[0.08] text-slate-100'
                          : 'border-amber-300 bg-amber-50/70 text-slate-900'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5 font-semibold text-amber-500">
                          <ShieldAlert className="h-4 w-4 shrink-0" aria-hidden="true" />
                          <span>Cleanup Approval</span>
                        </div>
                        <span
                          className={`text-[10px] tabular-nums ${
                            isDark ? 'text-amber-200/70' : 'text-amber-800/70'
                          }`}
                        >
                          {msg.timestamp}
                        </span>
                      </div>

                      <p
                        className={`mt-2 leading-relaxed ${
                          isDark ? 'text-slate-200' : 'text-slate-800'
                        }`}
                      >
                        {msg.text}
                      </p>

                      {msg.detail && (
                        <p
                          className={`mt-1.5 truncate text-[11px] font-mono ${
                            isDark ? 'text-amber-200/80' : 'text-amber-900/80'
                          }`}
                        >
                          {msg.detail}
                        </p>
                      )}

                      {msg.artifact && (
                        <ArtifactAttachmentCard
                          artifact={msg.artifact}
                          isDark={isDark}
                          onView={() => setActiveArtifact(msg.artifact ?? null)}
                        />
                      )}

                      <div className="mt-3 flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          disabled={msg.approvalResolved === 'cleaned' || ids.length === 0}
                          onClick={() => handleApproveClean(msg.id, ids, totalBytes)}
                          className="inline-flex min-h-[40px] sm:min-h-[34px] items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-emerald-700 disabled:opacity-55 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>
                            {msg.approvalResolved === 'cleaned'
                              ? 'Approved'
                              : 'Approve & Clean'}
                          </span>
                        </button>

                        <button
                          type="button"
                          disabled={ids.length === 0}
                          onClick={() => handleApproveReview(msg.id, ids)}
                          className="inline-flex min-h-[40px] sm:min-h-[34px] items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-indigo-700 disabled:opacity-55 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400"
                        >
                          <ListChecks className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Review in List</span>
                        </button>

                        {onOpenInHerdr && msg.herdrPath && (
                          <button
                            type="button"
                            onClick={() => onOpenInHerdr(msg.herdrPath!)}
                            className={`inline-flex min-h-[40px] sm:min-h-[34px] items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 ${
                              isDark
                                ? 'border-violet-500/35 bg-violet-500/10 text-violet-200 hover:bg-violet-500/20'
                                : 'border-violet-200 bg-violet-50 text-violet-800 hover:bg-violet-100'
                            }`}
                          >
                            <span>Open in Herdr</span>
                            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                }

                // Default: 'agent'
                return (
                  <div
                    key={msg.id}
                    className={`rounded-xl border p-3.5 text-xs shadow-sm ${
                      isDark
                        ? 'border-[#242935] bg-[#0F1115] text-slate-100'
                        : 'border-[#E2E8F0] bg-slate-50/80 text-slate-900'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <Bot
                          className={`h-3.5 w-3.5 ${
                            isDark ? 'text-slate-400' : 'text-slate-500'
                          }`}
                          aria-hidden="true"
                        />
                        <span
                          className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
                            isDark ? providerMeta.pillDark : providerMeta.pillLight
                          }`}
                        >
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${providerMeta.dot}`}
                            aria-hidden="true"
                          />
                          <span>{providerMeta.label}</span>
                        </span>
                      </div>
                      <span
                        className={`text-[10px] tabular-nums ${
                          isDark ? 'text-[#94A3B8]' : 'text-slate-500'
                        }`}
                      >
                        {msg.timestamp}
                      </span>
                    </div>

                    <p
                      className={`mt-2 leading-relaxed ${
                        isDark ? 'text-slate-200' : 'text-slate-700'
                      }`}
                    >
                      {msg.text}
                    </p>

                    {msg.artifact && (
                      <ArtifactAttachmentCard
                        artifact={msg.artifact}
                        isDark={isDark}
                        onView={() => setActiveArtifact(msg.artifact ?? null)}
                      />
                    )}

                    {onOpenInHerdr && msg.herdrPath && (
                      <div className="mt-2.5">
                        <button
                          type="button"
                          onClick={() => onOpenInHerdr(msg.herdrPath!)}
                          className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 ${
                            isDark
                              ? 'border-violet-500/35 bg-violet-500/10 text-violet-200 hover:bg-violet-500/20'
                              : 'border-violet-200 bg-violet-50 text-violet-800 hover:bg-violet-100'
                          }`}
                        >
                          <span>Open in Herdr</span>
                          <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
              <div ref={scrollEndRef} />
            </div>
          ) : (
            /* Artifacts Tab */
            <div className="flex-1 overflow-y-auto px-4 py-4 sm:px-5 space-y-3">
              {allArtifacts.length === 0 ? (
                <div
                  className={`flex flex-col items-center justify-center rounded-xl border border-dashed px-6 py-12 text-center ${
                    isDark
                      ? 'border-[#242935] text-[#94A3B8]'
                      : 'border-slate-300 text-slate-500'
                  }`}
                >
                  <FileStack className="h-8 w-8 opacity-60" aria-hidden="true" />
                  <p className="mt-2 text-xs font-medium">No artifacts generated yet</p>
                  <p className="mt-1 text-[11px] opacity-80">
                    Use a quick prompt below to generate a disk audit, cleanup diff, or JSON report.
                  </p>
                </div>
              ) : (
                allArtifacts.map((artifact) => (
                  <ArtifactAttachmentCard
                    key={artifact.id}
                    artifact={artifact}
                    isDark={isDark}
                    onView={() => setActiveArtifact(artifact)}
                    standalone
                  />
                ))
              )}
            </div>
          )}

          {/* Compose Footer */}
          <div
            className={`border-t px-4 pt-2.5 pb-3 sm:px-5 pb-safe ${
              isDark
                ? 'border-[#242935] bg-[#13161C]'
                : 'border-[#E2E8F0] bg-slate-50/90'
            }`}
          >
            {/* Quick-prompt chips */}
            <div className="mb-2.5 flex items-center gap-1.5 overflow-x-auto pb-0.5">
              {QUICK_PROMPTS.map((chip) => (
                <button
                  key={chip}
                  type="button"
                  onClick={() => submitPrompt(chip)}
                  className={`shrink-0 rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                    isDark
                      ? 'border-[#242935] bg-[#161920] text-slate-300 hover:border-indigo-500/40 hover:bg-indigo-500/10 hover:text-indigo-200'
                      : 'border-[#E2E8F0] bg-white text-slate-700 hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700'
                  }`}
                >
                  {chip}
                </button>
              ))}
            </div>

            {/* Input + Send */}
            <form onSubmit={handleFormSubmit} className="flex items-center gap-2">
              <input
                type="text"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder={`Ask ${providerMeta.label} about projects or artifacts…`}
                aria-label="Message agent"
                className={`min-h-[44px] sm:min-h-[38px] flex-1 rounded-xl border px-3.5 py-2 text-xs transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                  isDark
                    ? 'border-[#242935] bg-[#0F1115] text-slate-100 placeholder:text-slate-500'
                    : 'border-[#E2E8F0] bg-white text-slate-900 placeholder:text-slate-400'
                }`}
              />
              <button
                type="submit"
                disabled={!draft.trim()}
                aria-label="Send message"
                className="inline-flex min-h-[44px] min-w-[44px] sm:min-h-[38px] sm:min-w-[38px] shrink-0 items-center justify-center rounded-xl bg-indigo-600 px-3 text-white transition-colors hover:bg-indigo-700 disabled:opacity-45 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400"
              >
                <Send className="h-4 w-4" aria-hidden="true" />
              </button>
            </form>
          </div>
        </aside>
      </div>

      {/* Built-in Artifact Viewer Modal */}
      <ArtifactViewerModal
        artifact={activeArtifact}
        isDark={isDark}
        onClose={() => setActiveArtifact(null)}
        onSelectProjectIds={onApproveSelectIds}
      />
    </>
  );
};

interface ArtifactAttachmentCardProps {
  artifact: AgentArtifact;
  isDark: boolean;
  onView: () => void;
  standalone?: boolean;
}

const ArtifactAttachmentCard: React.FC<ArtifactAttachmentCardProps> = ({
  artifact,
  isDark,
  onView,
  standalone = false,
}) => {
  const kindStyle = ARTIFACT_KIND_STYLES[artifact.kind];

  return (
    <div
      className={`${standalone ? '' : 'mt-2.5'} relative overflow-hidden rounded-lg border transition-colors ${
        isDark
          ? 'border-[#242935] bg-[#161920] hover:border-slate-600/80'
          : 'border-[#E2E8F0] bg-white hover:border-slate-300'
      }`}
    >
      {/* Colored left accent bar */}
      <div
        className={`absolute inset-y-0 left-0 w-1 ${kindStyle.accentBar}`}
        aria-hidden="true"
      />

      <div className="flex items-center justify-between gap-3 py-2.5 pl-3.5 pr-3">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <span
              className={`inline-flex items-center gap-1 rounded-full border px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${
                isDark ? kindStyle.badgeDark : kindStyle.badgeLight
              }`}
            >
              {renderArtifactKindIcon(artifact.kind, 'h-2.5 w-2.5')}
              <span>{kindStyle.label}</span>
            </span>
            <span className="truncate font-mono text-xs font-semibold">
              {artifact.title}
            </span>
          </div>
          <p
            className={`mt-1 truncate text-[11px] ${
              isDark ? 'text-[#94A3B8]' : 'text-slate-500'
            }`}
          >
            {artifact.summary}
          </p>
        </div>

        <button
          type="button"
          onClick={onView}
          className={`inline-flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
            isDark
              ? 'border-[#242935] bg-[#0F1115] text-slate-200 hover:bg-white/[0.08]'
              : 'border-[#E2E8F0] bg-slate-50 text-slate-800 hover:bg-slate-100'
          }`}
        >
          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
          <span>View Artifact</span>
        </button>
      </div>
    </div>
  );
};
