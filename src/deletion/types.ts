export interface DeletionOptions {
  dryRun?: boolean;
  force?: boolean;
  recursive?: boolean;
  glob?: boolean;
  preserveRoot?: boolean;
  maxDepth?: number;
  followSymlinks?: boolean;
  interactive?: boolean;
  verbose?: boolean;
  silent?: boolean;
}

export interface DeletionTarget {
  path: string;
  type: 'file' | 'directory' | 'symlink';
  size: number;
  modified: Date;
  created: Date;
  name: string;
  parent: string;
}

export interface DeletionResult {
  success: boolean;
  path: string;
  error?: string;
  timestamp: Date;
  size?: number;
  recoverable: boolean;
}

export interface DeletionBatch {
  id: string;
  targets: DeletionTarget[];
  options: DeletionOptions;
  startTime: Date;
  endTime?: Date;
  results: DeletionResult[];
  totalSize: number;
  successCount: number;
  failureCount: number;
}

export interface DeletionHistory {
  batches: DeletionBatch[];
  totalDeleted: number;
  totalRecovered: number;
  totalSize: number;
  lastOperation: Date;
}

export interface SafetyCheck {
  path: string;
  safe: boolean;
  warnings: string[];
  requiresConfirmation: boolean;
  isSystemPath: boolean;
  isProtected: boolean;
  containsImportantFiles: boolean;
}

export interface RecoveryInfo {
  originalPath: string;
  trashPath?: string;
  deletedAt: Date;
  size: number;
  recoverable: boolean;
  expiresAt?: Date;
}

export interface DeletionPolicy {
  allowSystemPaths: boolean;
  allowHiddenFiles: boolean;
  allowEmptyDirectories: boolean;
  requireConfirmation: boolean;
  maxSizeWithoutConfirmation: number;
  protectedPaths: string[];
  protectedExtensions: string[];
  excludePatterns: string[];
}

export interface DeletionStats {
  filesDeleted: number;
  directoriesDeleted: number;
  totalSize: number;
  duration: number;
  errors: number;
  skipped: number;
}

export type DeletionCallback = (result: DeletionResult) => void;
export type ProgressCallback = (current: number, total: number, item: string) => void;
export type ConfirmationCallback = (target: DeletionTarget) => Promise<boolean>;