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

export type FilterTab = 'all' | 'stale' | 'large';

export type RuntimeMode = 'tauri' | 'electron' | 'preview';

export interface OneClickSettings {
  staleDays: number;
  autoScanOnLaunch: boolean;
  savedRoots: string[];
  lastRootPath: string | null;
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
  if (displayRoot && displayProject.startsWith(`${displayRoot}/`)) {
    return `${displayRoot}/${displayProject.slice(displayRoot.length + 1)}`;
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
