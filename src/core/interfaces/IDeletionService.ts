export interface IDeletionService {
  delete(paths: string[], options?: DeletionOptions): Promise<DeletionResult>;
  safeDelete(paths: string[], options?: SafeDeletionOptions): Promise<DeletionResult>;
  recover(recoveryId: string): Promise<RecoveryResult>;
  getHistory(options?: HistoryOptions): Promise<DeletionHistory[]>;
  validateDeletion(paths: string[]): Promise<ValidationResult>;
  scheduleDelete(paths: string[], schedule: DeletionSchedule): Promise<string>;
  cleanupOldFiles(directory: string, daysOld: number, options?: DeletionOptions): Promise<DeletionResult>;
  cleanupBySize(directory: string, maxTotalSize: number, options?: DeletionOptions): Promise<DeletionResult>;
  cleanupDuplicates(directory: string, keepStrategy: 'newest' | 'oldest' | 'largest' | 'smallest'): Promise<DeletionResult>;
}

export interface DeletionOptions {
  force?: boolean;
  recursive?: boolean;
  dryRun?: boolean;
  moveToTrash?: boolean;
  secure?: boolean;
  silent?: boolean;
  followSymlinks?: boolean;
  maxDepth?: number;
}

export interface SafeDeletionOptions extends DeletionOptions {
  requireConfirmation?: boolean;
  backupFirst?: boolean;
  backupLocation?: string;
  validationRules?: ValidationRule[];
}

export interface DeletionResult {
  success: boolean;
  deleted: string[];
  failed: string[];
  errors?: Error[];
  recoveryId?: string;
  backupPath?: string;
  totalSize?: number;
  duration?: number;
}

export interface RecoveryResult {
  success: boolean;
  recovered: string[];
  failed: string[];
  errors?: Error[];
}

export interface DeletionHistory {
  id: string;
  timestamp: Date;
  paths: string[];
  options: DeletionOptions;
  result: DeletionResult;
  recoverable: boolean;
}

export interface ValidationResult {
  valid: boolean;
  warnings: string[];
  errors: string[];
  safetyScore: number;
}

export interface ValidationRule {
  type: 'size' | 'extension' | 'path' | 'content';
  condition: string;
  action: 'warn' | 'block';
}

export interface DeletionSchedule {
  type: 'once' | 'daily' | 'weekly' | 'monthly';
  time?: Date;
  dayOfWeek?: number;
  dayOfMonth?: number;
}

export interface HistoryOptions {
  limit?: number;
  startDate?: Date;
  endDate?: Date;
  includeRecovered?: boolean;
}