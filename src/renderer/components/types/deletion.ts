export interface DeletionItem {
  path: string;
  name: string;
  type: 'file' | 'directory' | 'symlink';
  size: number;
  modified: Date;
  created: Date;
  parent: string;
  isNodeModules: boolean;
  projectName?: string;
  packageVersion?: string;
  isHighRisk: boolean;
  riskReasons: string[];
  isSystemFile: boolean;
  isProtected: boolean;
  itemCount?: number; // for directories
}

export interface DeletionSummary {
  items: DeletionItem[];
  totalSize: number;
  totalFiles: number;
  totalDirectories: number;
  highRiskItems: DeletionItem[];
  systemFiles: DeletionItem[];
  protectedItems: DeletionItem[];
  largeItems: DeletionItem[]; // > 1GB
  recentlyModified: DeletionItem[]; // modified within last 7 days
  projectContexts: ProjectContext[];
  estimatedTime: number; // seconds
  canUseTrash: boolean;
  recoveryOptions: RecoveryOption[];
  backupStatus: BackupStatus;
}

export interface ProjectContext {
  name: string;
  path: string;
  type: 'npm' | 'yarn' | 'pnpm' | 'unknown';
  packageFile?: string;
  affectedItems: DeletionItem[];
  totalSize: number;
  hasLockFile: boolean;
  lastModified: Date;
}

export interface RecoveryOption {
  type: 'trash' | 'backup' | 'none';
  available: boolean;
  timeWindow?: number; // days
  description: string;
  instructions?: string[];
}

export interface BackupStatus {
  enabled: boolean;
  lastBackup?: Date;
  backupSize?: number;
  location?: string;
  retention?: number; // days
}

export type RiskLevel = 'low' | 'medium' | 'high' | 'critical';

export interface RiskAssessment {
  level: RiskLevel;
  score: number; // 0-100
  factors: RiskFactor[];
  canProceed: boolean;
  requiresConfirmation: boolean;
  requiresDoubleConfirmation: boolean;
  blockedReasons?: string[];
}

export interface RiskFactor {
  type: 'size' | 'system' | 'recent' | 'protected' | 'project' | 'custom';
  severity: 'low' | 'medium' | 'high' | 'critical';
  description: string;
  impact: string;
  recommendation?: string;
}

export interface DeletionPreferences {
  preferTrash: boolean;
  skipConfirmationForSmallItems: boolean;
  maxSizeWithoutConfirmation: number; // bytes
  requireDoubleConfirmation: boolean;
  doubleConfirmationThreshold: number; // bytes
  showPreview: boolean;
  groupByProject: boolean;
  warnAboutRecentFiles: boolean;
  recentFileThreshold: number; // days
}

export interface DeletionAction {
  type: 'trash' | 'permanent';
  confirmed: boolean;
  skipSimilar: boolean;
  createBackup: boolean;
  timestamp: Date;
}