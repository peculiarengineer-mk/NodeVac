import Store from 'electron-store';
import crypto from 'crypto';
import { promises as fs } from 'fs';
import path from 'path';
import zlib from 'zlib';
import { promisify } from 'util';
import {
  StoreConfig,
  Schema,
  BackupOptions,
  RestoreOptions,
  SyncOptions,
  CacheOptions,
  DataQuery,
  WatchCallback,
  Transaction,
  Operation,
  ValidationResult,
  ValidationError,
  StorageMetrics,
  ExportOptions,
  ImportOptions,
  AuditLog
} from './types';

const gzip = promisify(zlib.gzip);
const gunzip = promisify(zlib.gunzip);

export class PersistenceAgent<T = any> {
  private store: Store<T>;
  private cache: Map<string, { value: any; expires: number }>;
  private watchers: Map<string, Set<WatchCallback>>;
  private transactions: Map<string, Transaction>;
  private metrics: StorageMetrics;
  private auditLog: AuditLog[];
  private syncInterval?: NodeJS.Timeout;
  private config: StoreConfig;

  constructor(config: StoreConfig) {
    this.config = config;
    
    // Initialize electron-store with config
    this.store = new Store({
      name: config.name,
      encryptionKey: config.encryptionKey,
      fileExtension: config.fileExtension || 'json',
      clearInvalidConfig: config.clearInvalidConfig !== false,
      serialize: config.serialize || JSON.stringify,
      deserialize: config.deserialize || JSON.parse,
      projectVersion: config.projectVersion,
      migrations: config.migrations,
      beforeEachMigration: config.beforeEachMigration,
      schema: this.convertSchema(config.schema),
      watch: config.watch || false,
      accessPropertiesByDotNotation: config.accessPropertiesByDotNotation !== false
    } as any);

    this.cache = new Map();
    this.watchers = new Map();
    this.transactions = new Map();
    this.auditLog = [];
    
    this.metrics = {
      totalKeys: 0,
      totalSize: 0,
      avgKeySize: 0,
      largestKey: { key: '', size: 0 },
      lastModified: new Date(),
      accessCount: 0,
      writeCount: 0,
      readCount: 0
    };

    this.updateMetrics();
  }

  // Core CRUD operations
  get<K extends keyof T>(key: K, defaultValue?: T[K]): T[K] | undefined {
    this.metrics.readCount++;
    this.metrics.accessCount++;
    
    // Check cache first
    const cached = this.getFromCache(key as string);
    if (cached !== undefined) {
      return cached;
    }

    const exists = this.store.has(key as string);
    const value = exists ? this.store.get(key as string) : defaultValue;
    if (exists && value !== undefined) {
      this.setCache(key as string, value);
    }
    
    this.logAudit({
      timestamp: new Date(),
      action: 'read',
      key: key as string,
      value
    });

    return value;
  }

  set<K extends keyof T>(key: K, value: T[K]): void {
    const hadKey = this.store.has(key as string);
    const oldValue = hadKey ? this.store.get(key as string) : undefined;
    
    this.store.set(key as string, value);
    this.setCache(key as string, value);

    for (const transaction of this.transactions.values()) {
      if (transaction.status === 'pending') {
        transaction.operations.push({
          type: 'set',
          key: key as string,
          value,
          previousValue: oldValue
        });
      }
    }
    
    this.metrics.writeCount++;
    this.metrics.accessCount++;
    this.metrics.lastModified = new Date();
    
    // Notify watchers
    this.notifyWatchers(key as string, value, oldValue);
    
    this.logAudit({
      timestamp: new Date(),
      action: 'write',
      key: key as string,
      value
    });

    this.updateMetrics();
  }

  delete<K extends keyof T>(key: K): void {
    const hadKey = this.store.has(key as string);
    const oldValue = hadKey ? this.store.get(key as string) : undefined;
    
    this.store.delete(key as string);
    this.invalidateCache(key as string);

    for (const transaction of this.transactions.values()) {
      if (transaction.status === 'pending') {
        transaction.operations.push({
          type: 'delete',
          key: key as string,
          previousValue: oldValue
        });
      }
    }
    
    this.metrics.accessCount++;
    this.metrics.lastModified = new Date();
    
    // Notify watchers
    this.notifyWatchers(key as string, undefined, oldValue);
    
    this.logAudit({
      timestamp: new Date(),
      action: 'delete',
      key: key as string
    });

    this.updateMetrics();
  }

  has<K extends keyof T>(key: K): boolean {
    this.metrics.accessCount++;
    return this.store.has(key as string);
  }

  clear(): void {
    this.store.clear();
    this.cache.clear();
    
    this.metrics.accessCount++;
    this.metrics.lastModified = new Date();
    
    this.logAudit({
      timestamp: new Date(),
      action: 'clear'
    });

    this.updateMetrics();
  }

  // Batch operations
  getMany<K extends keyof T>(keys: K[]): Partial<T> {
    const result: Partial<T> = {};
    
    for (const key of keys) {
      const value = this.get(key);
      if (value !== undefined) {
        result[key] = value;
      }
    }
    
    return result;
  }

  setMany(items: Partial<T>): void {
    const transaction = this.beginTransaction();
    
    try {
      for (const [key, value] of Object.entries(items)) {
        this.set(key as keyof T, value);
      }
      this.commitTransaction(transaction);
    } catch (error) {
      this.rollbackTransaction(transaction);
      throw error;
    }
  }

  // Transaction support
  beginTransaction(): string {
    const transactionId = crypto.randomUUID();
    
    this.transactions.set(transactionId, {
      id: transactionId,
      operations: [],
      timestamp: new Date(),
      status: 'pending'
    });
    
    return transactionId;
  }

  commitTransaction(transactionId: string): void {
    const transaction = this.transactions.get(transactionId);
    if (!transaction) {
      throw new Error('Transaction not found');
    }

    transaction.status = 'committed';
    this.transactions.delete(transactionId);
  }

  rollbackTransaction(transactionId: string): void {
    const transaction = this.transactions.get(transactionId);
    if (!transaction) {
      throw new Error('Transaction not found');
    }

    // Rollback operations in reverse order
    for (let i = transaction.operations.length - 1; i >= 0; i--) {
      const op = transaction.operations[i];
      
      if (op.type === 'set' && op.key) {
        if (op.previousValue !== undefined) {
          this.store.set(op.key, op.previousValue);
        } else {
          this.store.delete(op.key);
        }
      } else if (op.type === 'delete' && op.key && op.previousValue !== undefined) {
        this.store.set(op.key, op.previousValue);
      }
    }

    transaction.status = 'rolled-back';
    this.transactions.delete(transactionId);
    this.invalidateCache();
    this.updateMetrics();
  }

  // Watch functionality
  watch<K extends keyof T>(key: K, callback: WatchCallback): () => void {
    const keyStr = key as string;
    
    if (!this.watchers.has(keyStr)) {
      this.watchers.set(keyStr, new Set());
    }
    
    this.watchers.get(keyStr)!.add(callback);
    
    // Return unwatch function
    return () => {
      const callbacks = this.watchers.get(keyStr);
      if (callbacks) {
        callbacks.delete(callback);
        if (callbacks.size === 0) {
          this.watchers.delete(keyStr);
        }
      }
    };
  }

  private notifyWatchers(key: string, newValue: any, oldValue: any): void {
    const callbacks = this.watchers.get(key);
    if (callbacks) {
      for (const callback of callbacks) {
        try {
          callback(newValue, oldValue);
        } catch (error) {
          console.error('Error in watch callback:', error);
        }
      }
    }
  }

  // Backup and restore
  async backup(filePath: string, options: BackupOptions = {}): Promise<void> {
    const data = this.store.store;
    let content = JSON.stringify(data, null, options.compress ? 0 : 2);

    if (options.encrypt && options.password) {
      content = this.encrypt(content, options.password);
    }

    if (options.compress) {
      const compressed = await gzip(Buffer.from(content));
      await fs.writeFile(filePath, compressed);
    } else {
      await fs.writeFile(filePath, content);
    }

    if (options.includeMetadata) {
      const metaPath = filePath.replace(/\.[^.]+$/, '.meta.json');
      await fs.writeFile(metaPath, JSON.stringify({
        timestamp: new Date(),
        version: this.config.projectVersion,
        metrics: this.metrics,
        compressed: options.compress,
        encrypted: !!options.encrypt
      }, null, 2));
    }
  }

  async restore(filePath: string, options: RestoreOptions = {}): Promise<void> {
    let content: string;

    const fileContent = await fs.readFile(filePath);

    if (filePath.endsWith('.gz')) {
      const decompressed = await gunzip(fileContent);
      content = decompressed.toString();
    } else {
      content = fileContent.toString();
    }

    if (options.decrypt && options.password) {
      content = this.decrypt(content, options.password);
    }

    const data = JSON.parse(content);

    if (options.validate) {
      const validation = this.validateData(data);
      if (!validation.valid) {
        throw new Error(`Validation failed: ${validation.errors.map(e => e.message).join(', ')}`);
      }
    }

    if (options.overwrite) {
      this.store.clear();
    }

    for (const [key, value] of Object.entries(data)) {
      this.store.set(key, value);
    }

    this.invalidateCache();
    this.updateMetrics();
  }

  // Data validation
  private validateData(data: any): ValidationResult {
    const errors: ValidationError[] = [];
    
    if (!this.config.schema) {
      return { valid: true, errors };
    }

    // Validate against schema
    for (const [key, schemaType] of Object.entries(this.config.schema)) {
      const value = data[key];
      
      if (!this.validateValue(value, schemaType)) {
        errors.push({
          path: key,
          message: `Invalid type for ${key}`,
          expected: schemaType,
          actual: typeof value
        });
      }
    }

    return {
      valid: errors.length === 0,
      errors
    };
  }

  private validateValue(value: any, schemaType: any): boolean {
    if (typeof schemaType === 'string') {
      return typeof value === schemaType;
    }
    
    if (schemaType.type === 'array') {
      return Array.isArray(value);
    }
    
    if (schemaType.type === 'object') {
      return typeof value === 'object' && value !== null;
    }
    
    return true;
  }

  // Export/Import
  async export(filePath: string, options: ExportOptions): Promise<void> {
    const data = this.store.store;
    let content: string;

    switch (options.format) {
      case 'json':
        content = JSON.stringify(data, null, options.pretty ? 2 : 0);
        break;
      case 'csv':
        content = this.toCSV(data);
        break;
      case 'yaml':
        content = this.toYAML(data);
        break;
      case 'xml':
        content = this.toXML(data);
        break;
      default:
        throw new Error(`Unsupported format: ${options.format}`);
    }

    await fs.writeFile(filePath, content);
  }

  async import(filePath: string, options: ImportOptions): Promise<void> {
    const content = await fs.readFile(filePath, 'utf-8');
    let data: any;

    switch (options.format) {
      case 'json':
        data = JSON.parse(content);
        break;
      case 'csv':
        data = this.fromCSV(content);
        break;
      case 'yaml':
        data = this.fromYAML(content);
        break;
      case 'xml':
        data = this.fromXML(content);
        break;
      default:
        throw new Error(`Unsupported format: ${options.format}`);
    }

    if (options.transform) {
      data = options.transform(data);
    }

    if (options.validate) {
      const validation = this.validateData(data);
      if (!validation.valid) {
        throw new Error(`Validation failed: ${validation.errors.map(e => e.message).join(', ')}`);
      }
    }

    if (options.merge) {
      this.store.store = { ...this.store.store, ...data };
    } else {
      this.store.store = data;
    }

    this.invalidateCache();
    this.updateMetrics();
  }

  // Cache management
  private setCache(key: string, value: any, ttl?: number): void {
    const expires = ttl ? Date.now() + ttl : Infinity;
    this.cache.set(key, { value, expires });
  }

  private getFromCache(key: string): any {
    const cached = this.cache.get(key);
    
    if (cached) {
      if (cached.expires > Date.now()) {
        return cached.value;
      } else {
        this.cache.delete(key);
      }
    }
    
    return undefined;
  }

  private invalidateCache(key?: string): void {
    if (key) {
      this.cache.delete(key);
    } else {
      this.cache.clear();
    }
  }

  // Encryption/Decryption
  private encrypt(text: string, password: string): string {
    const algorithm = 'aes-256-gcm';
    const salt = crypto.randomBytes(32);
    const key = crypto.pbkdf2Sync(password, salt, 100000, 32, 'sha256');
    const iv = crypto.randomBytes(16);
    
    const cipher = crypto.createCipheriv(algorithm, key, iv);
    
    let encrypted = cipher.update(text, 'utf8', 'hex');
    encrypted += cipher.final('hex');
    
    const authTag = (cipher as any).getAuthTag();
    
    return JSON.stringify({
      salt: salt.toString('hex'),
      iv: iv.toString('hex'),
      authTag: authTag.toString('hex'),
      encrypted
    });
  }

  private decrypt(encryptedData: string, password: string): string {
    const data = JSON.parse(encryptedData);
    const algorithm = 'aes-256-gcm';
    
    const salt = Buffer.from(data.salt, 'hex');
    const key = crypto.pbkdf2Sync(password, salt, 100000, 32, 'sha256');
    const iv = Buffer.from(data.iv, 'hex');
    const authTag = Buffer.from(data.authTag, 'hex');
    
    const decipher = crypto.createDecipheriv(algorithm, key, iv);
    (decipher as any).setAuthTag(authTag);
    
    let decrypted = decipher.update(data.encrypted, 'hex', 'utf8');
    decrypted += decipher.final('utf8');
    
    return decrypted;
  }

  // Format converters (simplified)
  private toCSV(data: any): string {
    const entries = Object.entries(data);
    const header = 'key,value\n';
    const rows = entries.map(([k, v]) => `"${k}","${JSON.stringify(v)}"`).join('\n');
    return header + rows;
  }

  private fromCSV(content: string): any {
    const lines = content.split('\n');
    const result: any = {};
    
    for (let i = 1; i < lines.length; i++) {
      const [key, value] = lines[i].split(',').map(s => s.replace(/^"|"$/g, ''));
      if (key) {
        try {
          result[key] = JSON.parse(value);
        } catch {
          result[key] = value;
        }
      }
    }
    
    return result;
  }

  private toYAML(data: any): string {
    // Simplified YAML output
    return Object.entries(data)
      .map(([k, v]) => `${k}: ${JSON.stringify(v)}`)
      .join('\n');
  }

  private fromYAML(content: string): any {
    // Simplified YAML parsing
    const result: any = {};
    const lines = content.split('\n');
    
    for (const line of lines) {
      const [key, ...valueParts] = line.split(':');
      if (key) {
        const value = valueParts.join(':').trim();
        try {
          result[key.trim()] = JSON.parse(value);
        } catch {
          result[key.trim()] = value;
        }
      }
    }
    
    return result;
  }

  private toXML(data: any): string {
    let xml = '<?xml version="1.0" encoding="UTF-8"?>\n<data>\n';
    
    for (const [key, value] of Object.entries(data)) {
      xml += `  <${key}>${JSON.stringify(value)}</${key}>\n`;
    }
    
    xml += '</data>';
    return xml;
  }

  private fromXML(content: string): any {
    // Simplified XML parsing
    const result: any = {};
    const matches = content.matchAll(/<(\w+)>(.*?)<\/\1>/g);
    
    for (const match of matches) {
      const [, key, value] = match;
      if (key && key !== 'data') {
        try {
          result[key] = JSON.parse(value);
        } catch {
          result[key] = value;
        }
      }
    }
    
    return result;
  }

  // Metrics
  private updateMetrics(): void {
    const data = (this.store.store ?? {}) as Record<string, any>;
    const keys = Object.keys(data);
    
    this.metrics.totalKeys = keys.length;
    const serializedAll = JSON.stringify(data) ?? '';
    this.metrics.totalSize = serializedAll.length;
    this.metrics.avgKeySize = keys.length > 0 ? this.metrics.totalSize / keys.length : 0;
    
    let largestKey = { key: '', size: 0 };
    for (const key of keys) {
      const serializedValue = JSON.stringify(data[key]);
      const size = serializedValue ? serializedValue.length : 0;
      if (size > largestKey.size) {
        largestKey = { key, size };
      }
    }
    this.metrics.largestKey = largestKey;
  }

  getMetrics(): StorageMetrics {
    return { ...this.metrics };
  }

  // Audit logging
  private logAudit(entry: AuditLog): void {
    this.auditLog.push(entry);
    
    // Keep only last 1000 entries
    if (this.auditLog.length > 1000) {
      this.auditLog.shift();
    }
  }

  getAuditLog(limit?: number): AuditLog[] {
    return limit ? this.auditLog.slice(-limit) : [...this.auditLog];
  }

  // Schema helpers
  private convertSchema(schema?: Schema): any {
    if (!schema) return undefined;
    
    const converted: any = {};
    
    for (const [key, type] of Object.entries(schema)) {
      if (typeof type === 'string') {
        converted[key] = { type };
      } else {
        converted[key] = type;
      }
    }
    
    return converted;
  }

  // Cleanup
  destroy(): void {
    if (this.syncInterval) {
      clearInterval(this.syncInterval);
    }
    this.watchers.clear();
    this.cache.clear();
    this.transactions.clear();
  }
}