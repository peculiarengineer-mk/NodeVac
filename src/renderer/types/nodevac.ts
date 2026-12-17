export type PackageManager = 'pnpm' | 'npm' | 'yarn' | 'bun' | 'none';

export interface ProjectItem {
  id: string;
  name: string;
  projectPath: string;
  nodeModulesPath: string;
  sizeBytes: number;
  fileCount: number;
  lastModifiedMs: number;
  ageDays: number;
  packageManager: PackageManager;
  hasLockfile: boolean;
  isWorktree?: boolean;
  agentActive?: boolean;
  agentName?: string | null;
  gitBranch?: string | null;
}

export interface ScanSummary {
  rootPath: string;
  projects: ProjectItem[];
  totalSizeBytes: number;
  scanDurationMs: number;
}

export interface CleanItemResult {
  path: string;
  success: boolean;
  freedBytes: number;
  error?: string;
}

export interface CleanResult {
  results: CleanItemResult[];
  totalFreedBytes: number;
  successCount: number;
  failedCount: number;
}

export type FilterTab = 'all' | 'stale' | 'large' | 'worktrees';

export type SortField = 'size' | 'age' | 'name';

export type SortDirection = 'asc' | 'desc';

export type AgentProvider = 'herdr' | 'claude' | 'codex' | 'custom';

export type RuntimeMode = 'tauri' | 'electron' | 'preview';

export interface OneClickSettings {
  staleDays: number;
  autoScanOnLaunch: boolean;
  savedRoots: string[];
  lastRootPath: string | null;
  protectedIds: string[];
  agentProvider: AgentProvider;
  herdrHost: string;
}

export interface AgentProposal {
  id: string;
  agentName: string;
  title: string;
  description: string;
  projectIds: string[];
  totalBytes: number;
  createdAtMs: number;
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  const exponent = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  const value = bytes / Math.pow(1024, exponent);
  if (exponent === 0) return `${Math.round(value)} B`;
  if (value >= 100) return `${value.toFixed(0)} ${units[exponent]}`;
  if (value >= 10) return `${value.toFixed(1)} ${units[exponent]}`;
  return `${value.toFixed(2)} ${units[exponent]}`;
}

export function formatDisplayPath(fullPath: string): string {
  if (!fullPath) return '';
  return fullPath
    .replace(/^\/Users\/[^/]+/, '~')
    .replace(/^\/home\/[^/]+/, '~')
    .replace(/^[A-Za-z]:\\Users\\[^\\]+/, '~');
}

export function formatRelativePath(projectPath: string, rootPath: string): string {
  const displayProject = formatDisplayPath(projectPath);
  const displayRoot = formatDisplayPath(rootPath).replace(/\/$/, '');
  if (displayRoot) {
    const normalizedProject = displayProject.replace(/\/$/, '');
    if (normalizedProject === displayRoot) {
      return '.';
    }
    if (displayProject.startsWith(`${displayRoot}/`)) {
      return displayProject.slice(displayRoot.length + 1);
    }
  }
  return displayProject;
}

export function getRestoreCommand(packageManager: PackageManager): string {
  switch (packageManager) {
    case 'pnpm':
      return 'pnpm install';
    case 'yarn':
      return 'yarn install';
    case 'bun':
      return 'bun install';
    case 'npm':
      return 'npm ci';
    case 'none':
    default:
      return 'npm install';
  }
}

export function buildAgentPrompt(
  project: ProjectItem,
  intent: 'reinstall' | 'audit' | 'inspect'
): string {
  const restoreCmd = getRestoreCommand(project.packageManager);
  const branchContext = project.gitBranch ? ` on branch ${project.gitBranch}` : '';
  const location = `${project.name} (${project.projectPath}${branchContext})`;

  switch (intent) {
    case 'reinstall':
      return `Reinstall dependencies for ${location} by running \`${restoreCmd}\` and verify the workspace builds cleanly.`;
    case 'audit':
      return `Audit dependencies and disk usage (${formatBytes(project.sizeBytes)}) in ${location}. Confirm whether \`node_modules\` can be safely cleaned and restored later with \`${restoreCmd}\`.`;
    case 'inspect':
    default:
      return `Inspect ${location} (${formatBytes(project.sizeBytes)} in node_modules). Check for active tasks or uncommitted work before cleaning; restore with \`${restoreCmd}\` if needed.`;
  }
}

export function buildAgentsMdSnippet(provider: AgentProvider): string {
  switch (provider) {
    case 'herdr':
      return [
        '## NodeVac Disk Hygiene (Herdr)',
        '- Before cleaning `node_modules` in an active Herdr session, verify no worktree build or test task is running.',
        '- Prefer moving idle worktree `node_modules` to Trash via NodeVac and restore with the project lockfile command (`pnpm install`, `yarn install`, `bun install`, or `npm ci`).',
        '- Open workspaces directly in Herdr to approve cleanup proposals across parallel agent worktrees.',
      ].join('\n');
    case 'claude':
      return [
        '## NodeVac Disk Hygiene (Claude Code)',
        '- Run `nodevac` or approve NodeVac cleanup proposals to reclaim disk space from stale `node_modules` directories.',
        '- Avoid deleting `node_modules` in worktrees with active Claude Code sessions; restore cleaned projects with their package manager install command.',
      ].join('\n');
    case 'codex':
      return [
        '## NodeVac Disk Hygiene (Codex)',
        '- Check `git worktree list` before purging `node_modules` so active Codex worktrees stay intact.',
        '- After NodeVac cleans an idle project, run its lockfile restore command (`pnpm install` / `npm ci` / `yarn install` / `bun install`) before executing tests.',
      ].join('\n');
    case 'custom':
    default:
      return [
        '## NodeVac Disk Hygiene',
        '- Use NodeVac to identify and safely trash stale or oversized `node_modules` directories across local repositories and git worktrees.',
        '- Skip directories with active agent sessions and restore cleaned dependencies with the project package manager.',
      ].join('\n');
  }
}
