export interface IPersistenceService {
  getData(collection: string, query?: Query): Promise<any[]>;
  saveData(collection: string, data: any): Promise<SaveResult>;
  updateData(collection: string, id: string, data: any): Promise<UpdateResult>;
  deleteData(collection: string, id: string | string[]): Promise<DeleteResult>;
  migrate(config: MigrationConfig, progressCallback?: (progress: number) => void): Promise<MigrationResult>;
  sync(options?: SyncOptions): Promise<SyncResult>;
  getCacheStats(): Promise<CacheStats>;
  clearCache(entries?: string[]): Promise<void>;
  backup(options?: BackupOptions): Promise<BackupResult>;
  restore(backupId: string): Promise<RestoreResult>;
}

export interface Query {
  filter?: Record<string, any>;
  sort?: Record<string, 1 | -1>;
  limit?: number;
  skip?: number;
  projection?: string[];
}

export interface SaveResult {
  success: boolean;
  id: string;
  timestamp: Date;
}

export interface UpdateResult {
  success: boolean;
  modified: number;
  timestamp: Date;
}

export interface DeleteResult {
  success: boolean;
  deleted: number;
  timestamp: Date;
}

export interface MigrationConfig {
  source: string;
  target: string;
  mappings: Record<string, string>;
  options: {
    validateData?: boolean;
    createBackup?: boolean;
    dryRun?: boolean;
  };
}

export interface MigrationResult {
  success: boolean;
  migratedCount: number;
  errors: string[];
  duration: number;
  backupId?: string;
}

export interface SyncOptions {
  direction?: 'push' | 'pull' | 'bidirectional';
  conflictResolution?: 'local' | 'remote' | 'newest' | 'manual';
  collections?: string[];
}

export interface SyncResult {
  success: boolean;
  synced: number;
  conflicts: SyncConflict[];
  duration: number;
}

export interface SyncConflict {
  id: string;
  collection: string;
  localVersion: any;
  remoteVersion: any;
  resolution?: 'local' | 'remote' | 'merged';
}

export interface CacheStats {
  usedSize: number;
  maxSize: number;
  hits: number;
  misses: number;
  hitRate: number;
  entries: number;
}

export interface BackupOptions {
  collections?: string[];
  compress?: boolean;
  encrypt?: boolean;
  location?: string;
}

export interface BackupResult {
  success: boolean;
  backupId: string;
  location: string;
  size: number;
  timestamp: Date;
}

export interface RestoreResult {
  success: boolean;
  restoredCollections: string[];
  restoredDocuments: number;
  errors: string[];
}