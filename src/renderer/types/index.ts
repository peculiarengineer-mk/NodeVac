export interface NodeModulesEntry {
  path: string;
  projectPath: string;
  sizeBytes: number;
  mtimeMs: number;
  lastAccessMs?: number;
  isHuge: boolean;
  isMedium: boolean;
  ageDays: number;
}

export interface ScanResult {
  totalBytes: number;
  entries: NodeModulesEntry[];
  scannedCount: number;
  errors: ScanError[];
}

export interface ScanError {
  path: string;
  error: string;
  type: 'permission' | 'access' | 'unknown';
}

export interface ScanProgress {
  found: number;
  sizedCount: number;
  totalBytesSoFar: number;
  currentPath: string;
  estimatedTotal?: number;
}

export interface DeletionResult {
  deleted: string[];
  failed: string[];
  bytesFreed: number;
  errors: DeletionError[];
}

export interface DeletionError {
  path: string;
  error: string;
  type: 'permission' | 'locked' | 'notFound' | 'unknown';
}

export interface DeletionProgress {
  current: number;
  total: number;
  currentPath: string;
  bytesFreedSoFar: number;
}

export interface HistoryItem {
  id: string;
  timestamp: number;
  count: number;
  bytesFreed: number;
  paths: string[];
}

export interface Settings {
  scanRoot: string;
  daysOldDefault: number;
  recentWindowDays: number;
  autoSelectOld: boolean;
  confirmDeletion: boolean;
}

export type ScanStatus = 'idle' | 'scanning' | 'complete' | 'error';
export type DeleteStatus = 'idle' | 'confirming' | 'deleting' | 'complete' | 'error';
export type SortColumn = 'size' | 'path' | 'lastModified' | 'project';
export type SortDirection = 'asc' | 'desc';

// Enhanced table features types
export interface SortConfig {
  column: SortColumn;
  direction: SortDirection;
  priority: number; // for multi-column sorting
}

export type TableDensity = 'comfortable' | 'compact';
export type SizeFilterPreset = 'all' | 'large' | 'huge' | 'custom';

export interface SizeFilter {
  preset: SizeFilterPreset;
  minSize?: number; // in bytes
  maxSize?: number; // in bytes
  customLabel?: string;
}

export interface ColumnConfig {
  key: string;
  label: string;
  visible: boolean;
  width: number;
  pinned: boolean;
  order: number;
}

export interface TablePreferences {
  sortConfigs: SortConfig[];
  sizeFilter: SizeFilter;
  density: TableDensity;
  columns: ColumnConfig[];
  expandedRows: Set<string>;
}

export interface SelectionAction {
  key: string;
  label: string;
  icon: string;
  action: (paths: string[]) => void;
  variant?: 'default' | 'danger' | 'primary';
}

export interface ExpandedRowData {
  dependencies?: PackageDependency[];
  fileTypes?: FileTypeBreakdown[];
  relatedFiles?: string[];
  modificationHistory?: ModificationEntry[];
}

export interface PackageDependency {
  name: string;
  version: string;
  size: number;
  type: 'dependency' | 'devDependency' | 'peerDependency';
}

export interface FileTypeBreakdown {
  extension: string;
  count: number;
  size: number;
}

export interface ModificationEntry {
  timestamp: number;
  action: string;
  details?: string;
}