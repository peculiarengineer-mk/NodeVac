export interface StoreConfig {
  name: string;
  encryptionKey?: string;
  fileExtension?: string;
  clearInvalidConfig?: boolean;
  serialize?: (value: any) => string;
  deserialize?: (text: string) => any;
  projectVersion?: string;
  migrations?: MigrationMap;
  beforeEachMigration?: (store: any, context: MigrationContext) => void;
  schema?: Schema;
  watch?: boolean;
  accessPropertiesByDotNotation?: boolean;
}

export interface Schema {
  [key: string]: SchemaType;
}

export type SchemaType = 
  | 'string'
  | 'number'
  | 'boolean'
  | 'array'
  | 'object'
  | SchemaObject
  | SchemaArray;

export interface SchemaObject {
  type: 'object';
  properties: Schema;
  required?: string[];
  default?: any;
}

export interface SchemaArray {
  type: 'array';
  items: SchemaType;
  default?: any[];
}

export interface MigrationMap {
  [version: string]: (store: any) => void;
}

export interface MigrationContext {
  fromVersion: string;
  toVersion: string;
  finalVersion: string;
  versions: string[];
}

export interface BackupOptions {
  compress?: boolean;
  encrypt?: boolean;
  password?: string;
  includeMetadata?: boolean;
}

export interface RestoreOptions {
  decrypt?: boolean;
  password?: string;
  overwrite?: boolean;
  validate?: boolean;
}

export interface SyncOptions {
  interval?: number;
  conflictResolution?: 'local' | 'remote' | 'merge' | 'manual';
  syncPath?: string;
  autoSync?: boolean;
}

export interface CacheOptions {
  ttl?: number;
  maxSize?: number;
  strategy?: 'lru' | 'lfu' | 'fifo';
}

export interface DataQuery {
  path?: string;
  filter?: (value: any) => boolean;
  sort?: { field: string; order: 'asc' | 'desc' };
  limit?: number;
  offset?: number;
}

export interface WatchCallback {
  (newValue: any, oldValue: any): void;
}

export interface Transaction {
  id: string;
  operations: Operation[];
  timestamp: Date;
  status: 'pending' | 'committed' | 'rolled-back';
}

export interface Operation {
  type: 'set' | 'delete' | 'clear';
  key?: string;
  value?: any;
  previousValue?: any;
}

export interface ValidationResult {
  valid: boolean;
  errors: ValidationError[];
}

export interface ValidationError {
  path: string;
  message: string;
  expected: any;
  actual: any;
}

export interface StorageMetrics {
  totalKeys: number;
  totalSize: number;
  avgKeySize: number;
  largestKey: { key: string; size: number };
  lastModified: Date;
  accessCount: number;
  writeCount: number;
  readCount: number;
}

export interface ExportOptions {
  format: 'json' | 'csv' | 'xml' | 'yaml';
  pretty?: boolean;
  includeSchema?: boolean;
  filter?: DataQuery;
}

export interface ImportOptions {
  format: 'json' | 'csv' | 'xml' | 'yaml';
  merge?: boolean;
  validate?: boolean;
  transform?: (data: any) => any;
}

export interface EncryptionOptions {
  algorithm?: 'aes-256-gcm' | 'aes-256-cbc';
  salt?: string;
  iterations?: number;
}

export interface CompressionOptions {
  algorithm?: 'gzip' | 'deflate' | 'brotli';
  level?: number;
}

export interface IndexConfig {
  fields: string[];
  unique?: boolean;
  sparse?: boolean;
  name?: string;
}

export interface SearchOptions {
  query: string;
  fields?: string[];
  fuzzy?: boolean;
  limit?: number;
}

export interface AuditLog {
  timestamp: Date;
  action: 'read' | 'write' | 'delete' | 'clear';
  key?: string;
  value?: any;
  user?: string;
  metadata?: any;
}