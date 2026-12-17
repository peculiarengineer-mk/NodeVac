import {
  formatBytes,
  type AgentProposal,
  type CleanItemResult,
  type CleanResult,
  type PackageManager,
  type ProjectItem,
  type RuntimeMode,
  type ScanSummary,
} from '../types/nodevac';

interface TauriInternals {
  invoke: <T>(cmd: string, args?: Record<string, unknown>) => Promise<T>;
}

interface LegacyElectronAPI {
  selectDirectory?: () => Promise<string | null>;
  openDirectoryDialog?: () => Promise<string | null>;
  scanDirectory?: (path: string) => Promise<unknown>;
  deleteDirectories?: (paths: string[], options?: { permanent?: boolean }) => Promise<unknown>;
  revealInFinder?: (path: string) => Promise<void>;
  openPath?: (path: string) => Promise<void>;
}

function getTauriInternals(): TauriInternals | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as { __TAURI_INTERNALS__?: TauriInternals };
  if ('__TAURI_INTERNALS__' in window && win.__TAURI_INTERNALS__ && typeof win.__TAURI_INTERNALS__.invoke === 'function') {
    return win.__TAURI_INTERNALS__;
  }
  return null;
}

function getElectronAPI(): LegacyElectronAPI | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as { electronAPI?: LegacyElectronAPI };
  if (win.electronAPI && typeof win.electronAPI === 'object') {
    return win.electronAPI;
  }
  return null;
}

export function isTauriRuntime(): boolean {
  return getTauriInternals() !== null;
}

export function getRuntimeMode(): RuntimeMode {
  if (isTauriRuntime()) return 'tauri';
  if (getElectronAPI()) return 'electron';
  return 'preview';
}

const DAY_MS = 24 * 60 * 60 * 1000;

function createDemoProjects(rootPath: string): ProjectItem[] {
  const now = Date.now();
  const base = rootPath.replace(/\/$/, '') || '/Users/dev/projects';

  const specs: Array<{
    name: string;
    rel: string;
    sizeMb: number;
    files: number;
    ageDays: number;
    pm: PackageManager;
    hasLockfile: boolean;
    isWorktree?: boolean;
    agentActive?: boolean;
    agentName?: string | null;
    gitBranch?: string | null;
  }> = [
    {
      name: 'acme-web-monorepo',
      rel: 'work/acme-web-monorepo',
      sizeMb: 2468,
      files: 68420,
      ageDays: 112,
      pm: 'pnpm',
      hasLockfile: true,
    },
    {
      name: 'design-system-v2',
      rel: 'work/design-system-v2',
      sizeMb: 1384,
      files: 41290,
      ageDays: 94,
      pm: 'yarn',
      hasLockfile: true,
    },
    {
      name: 'legacy-admin-portal',
      rel: 'clients/legacy-admin-portal',
      sizeMb: 1095,
      files: 35810,
      ageDays: 165,
      pm: 'npm',
      hasLockfile: true,
    },
    {
      name: 'shader-playground',
      rel: 'experiments/shader-playground',
      sizeMb: 742,
      files: 19450,
      ageDays: 78,
      pm: 'none',
      hasLockfile: false,
    },
    {
      name: 'analytics-dashboard',
      rel: 'work/analytics-dashboard',
      sizeMb: 618,
      files: 22104,
      ageDays: 47,
      pm: 'pnpm',
      hasLockfile: true,
    },
    {
      name: 'docs-site-astro',
      rel: 'oss/docs-site-astro',
      sizeMb: 486,
      files: 16320,
      ageDays: 39,
      pm: 'bun',
      hasLockfile: true,
      isWorktree: true,
      gitBranch: 'agent/cleanup-wt',
    },
    {
      name: 'stripe-webhook-demo',
      rel: 'scratch/stripe-webhook-demo',
      sizeMb: 342,
      files: 11480,
      ageDays: 54,
      pm: 'npm',
      hasLockfile: true,
      isWorktree: true,
      gitBranch: 'agent/cleanup-wt',
    },
    {
      name: 'realtime-collab-app',
      rel: 'work/realtime-collab-app',
      sizeMb: 894,
      files: 27900,
      ageDays: 3,
      pm: 'pnpm',
      hasLockfile: true,
      agentActive: true,
      agentName: 'Herdr · Claude',
      gitBranch: 'feat/live-cursors',
    },
    {
      name: 'nodevac-desktop',
      rel: 'nodevac-desktop',
      sizeMb: 528,
      files: 14860,
      ageDays: 1,
      pm: 'npm',
      hasLockfile: true,
      agentActive: true,
      agentName: 'Herdr · Codex',
      gitBranch: 'ui/ios-companion',
    },
    {
      name: 'cli-release-helper',
      rel: 'oss/cli-release-helper',
      sizeMb: 194,
      files: 6840,
      ageDays: 18,
      pm: 'bun',
      hasLockfile: true,
    },
  ];

  return specs
    .map((spec) => {
      const projectPath = `${base}/${spec.rel}`;
      const nodeModulesPath = `${projectPath}/node_modules`;
      return {
        id: nodeModulesPath,
        name: spec.name,
        projectPath,
        nodeModulesPath,
        sizeBytes: Math.round(spec.sizeMb * 1024 * 1024),
        fileCount: spec.files,
        lastModifiedMs: now - spec.ageDays * DAY_MS,
        ageDays: spec.ageDays,
        packageManager: spec.pm,
        hasLockfile: spec.hasLockfile,
        isWorktree: spec.isWorktree ?? false,
        agentActive: spec.agentActive ?? false,
        agentName: spec.agentName ?? null,
        gitBranch: spec.gitBranch ?? null,
      };
    })
    .sort((a, b) => b.sizeBytes - a.sizeBytes);
}

const demoStore = new Map<string, ProjectItem[]>();

function getOrSeedDemoProjects(rootPath: string): ProjectItem[] {
  const normalized = rootPath.replace(/\/$/, '') || '/Users/dev/projects';
  if (!demoStore.has(normalized)) {
    demoStore.set(normalized, createDemoProjects(normalized));
  }
  return demoStore.get(normalized)!;
}

export async function getDefaultRoots(): Promise<string[]> {
  const tauri = getTauriInternals();
  if (tauri) {
    return tauri.invoke<string[]>('get_default_roots');
  }

  return ['/Users/dev/projects', '/Users/dev/workspace', '/Users/dev/oss'];
}

export async function pickDirectory(): Promise<string | null> {
  const tauri = getTauriInternals();
  if (tauri) {
    return tauri.invoke<string | null>('pick_directory');
  }

  const electron = getElectronAPI();
  if (electron?.selectDirectory) {
    return electron.selectDirectory();
  }
  if (electron?.openDirectoryDialog) {
    return electron.openDirectoryDialog();
  }

  const nextDemoRoots = ['/Users/dev/projects', '/Users/dev/workspace', '/Users/dev/clients'];
  return nextDemoRoots[Math.floor(Math.random() * nextDemoRoots.length)];
}

export async function scanProjects(rootPath: string): Promise<ScanSummary> {
  const tauri = getTauriInternals();
  if (tauri) {
    return tauri.invoke<ScanSummary>('scan_projects', { rootPath });
  }

  const start = performance.now();
  await new Promise((resolve) => setTimeout(resolve, 260));
  const projects = [...getOrSeedDemoProjects(rootPath)].sort((a, b) => b.sizeBytes - a.sizeBytes);
  const totalSizeBytes = projects.reduce((sum, item) => sum + item.sizeBytes, 0);

  return {
    rootPath,
    projects,
    totalSizeBytes,
    scanDurationMs: Math.max(42, Math.round(performance.now() - start)),
  };
}

export async function cleanProjects(paths: string[], permanent = false): Promise<CleanResult> {
  const tauri = getTauriInternals();
  if (tauri) {
    return tauri.invoke<CleanResult>('clean_projects', { paths, permanent });
  }

  const electron = getElectronAPI();
  if (electron?.deleteDirectories) {
    const raw = (await electron.deleteDirectories(paths, { permanent })) as Partial<CleanResult> | null;
    if (raw && Array.isArray(raw.results)) {
      return {
        results: raw.results,
        totalFreedBytes: raw.totalFreedBytes ?? 0,
        successCount: raw.successCount ?? raw.results.filter((r) => r.success).length,
        failedCount: raw.failedCount ?? raw.results.filter((r) => !r.success).length,
      };
    }
  }

  await new Promise((resolve) => setTimeout(resolve, 220));
  const pathSet = new Set(paths);
  const results: CleanItemResult[] = [];
  let totalFreedBytes = 0;

  for (const [root, items] of demoStore.entries()) {
    const remaining: ProjectItem[] = [];
    for (const item of items) {
      if (pathSet.has(item.nodeModulesPath)) {
        results.push({
          path: item.nodeModulesPath,
          success: true,
          freedBytes: item.sizeBytes,
        });
        totalFreedBytes += item.sizeBytes;
      } else {
        remaining.push(item);
      }
    }
    demoStore.set(root, remaining);
  }

  for (const p of paths) {
    if (!results.some((r) => r.path === p)) {
      results.push({ path: p, success: true, freedBytes: 0 });
    }
  }

  return {
    results,
    totalFreedBytes,
    successCount: results.filter((r) => r.success).length,
    failedCount: results.filter((r) => !r.success).length,
  };
}

export async function revealInFinder(path: string): Promise<void> {
  const tauri = getTauriInternals();
  if (tauri) {
    await tauri.invoke<void>('reveal_in_finder', { path });
    return;
  }

  const electron = getElectronAPI();
  if (electron?.revealInFinder) {
    await electron.revealInFinder(path);
    return;
  }
  if (electron?.openPath) {
    await electron.openPath(path);
  }
}

export async function openTrash(): Promise<void> {
  const tauri = getTauriInternals();
  if (tauri) {
    await tauri.invoke<void>('open_trash');
  }
}

export async function openInHerdr(path: string): Promise<void> {
  const tauri = getTauriInternals();
  if (tauri) {
    await tauri.invoke<void>('open_in_herdr', { path });
  }
}

const LARGE_PROPOSAL_THRESHOLD_BYTES = 500 * 1024 * 1024;

export function buildAgentProposals(
  projects: ProjectItem[],
  staleDays: number,
  protectedIds: string[]
): AgentProposal[] {
  const protectedSet = new Set(protectedIds);
  const eligible = projects.filter(
    (project) => !project.agentActive && !protectedSet.has(project.id)
  );

  const proposals: AgentProposal[] = [];
  const now = Date.now();

  const idleWorktrees = eligible.filter((project) => project.isWorktree);
  if (idleWorktrees.length > 0) {
    const totalBytes = idleWorktrees.reduce((sum, item) => sum + item.sizeBytes, 0);
    const count = idleWorktrees.length;
    proposals.push({
      id: 'proposal-idle-worktrees',
      agentName: 'Herdr · Disk Watch',
      title: `Clean ${count} idle worktree${count === 1 ? '' : 's'}`,
      description: `Reclaim ${formatBytes(totalBytes)} from ${count} inactive git worktree${count === 1 ? '' : 's'} with no active agent session.`,
      projectIds: idleWorktrees.map((item) => item.id),
      totalBytes,
      createdAtMs: now,
    });
  }

  const staleProjects = eligible.filter(
    (project) => !project.isWorktree && project.ageDays >= staleDays
  );
  const staleTotalBytes = staleProjects.reduce((sum, item) => sum + item.sizeBytes, 0);
  if (
    staleProjects.length > 0 &&
    (staleProjects.length >= 2 || staleTotalBytes >= LARGE_PROPOSAL_THRESHOLD_BYTES)
  ) {
    const count = staleProjects.length;
    proposals.push({
      id: 'proposal-stale-cleanup',
      agentName: 'Herdr · Sweeper',
      title: `Clean ${count} stale project${count === 1 ? '' : 's'}`,
      description: `Move ${formatBytes(staleTotalBytes)} of node_modules untouched for ${staleDays}+ days to Trash.`,
      projectIds: staleProjects.map((item) => item.id),
      totalBytes: staleTotalBytes,
      createdAtMs: now,
    });
  }

  return proposals;
}
