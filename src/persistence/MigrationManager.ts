import { MigrationMap, MigrationContext } from './types';
import semver from 'semver';

export class MigrationManager {
  private migrations: Map<string, (store: any) => void | Promise<void>>;
  private currentVersion: string;
  private targetVersion: string;

  constructor(currentVersion: string, targetVersion: string) {
    this.migrations = new Map();
    this.currentVersion = currentVersion;
    this.targetVersion = targetVersion;
  }

  registerMigration(version: string, migration: (store: any) => void | Promise<void>): void {
    if (!semver.valid(version)) {
      throw new Error(`Invalid version: ${version}`);
    }
    this.migrations.set(version, migration);
  }

  registerMigrations(migrations: MigrationMap): void {
    for (const [version, migration] of Object.entries(migrations)) {
      this.registerMigration(version, migration);
    }
  }

  async migrate(store: any): Promise<void> {
    const versions = this.getVersionPath();
    
    if (versions.length === 0) {
      console.log('No migrations needed');
      return;
    }

    console.log(`Migrating from ${this.currentVersion} to ${this.targetVersion}`);
    
    const context: MigrationContext = {
      fromVersion: this.currentVersion,
      toVersion: this.targetVersion,
      finalVersion: this.targetVersion,
      versions
    };

    for (const version of versions) {
      const migration = this.migrations.get(version);
      
      if (migration) {
        console.log(`Running migration for version ${version}`);
        // Create backup before migration
        const backup = this.createBackup(store);
        
        try {
          await migration(store);
          
          console.log(`Migration ${version} completed successfully`);
        } catch (error) {
          console.error(`Migration ${version} failed:`, error);
          await this.rollback(store, backup);
          throw new Error(`Migration failed at version ${version}: ${error}`);
        }
      }
    }

    console.log('All migrations completed successfully');
  }

  private getVersionPath(): string[] {
    const versions = Array.from(this.migrations.keys()).sort(semver.compare);
    const path: string[] = [];

    for (const version of versions) {
      if (semver.gt(version, this.currentVersion) && semver.lte(version, this.targetVersion)) {
        path.push(version);
      }
    }

    return path;
  }

  private createBackup(store: any): any {
    // Create a deep clone of the store data
    return JSON.parse(JSON.stringify(store.store || store));
  }

  async rollback(store: any, backup: any): Promise<void> {
    // Restore from backup
    if (store.store) {
      store.store = backup;
    } else {
      Object.keys(store).forEach(key => delete store[key]);
      Object.assign(store, backup);
    }
  }

  // Built-in migration helpers
  static renameKey(store: any, oldKey: string, newKey: string): void {
    if (store.has(oldKey)) {
      const value = store.get(oldKey);
      store.set(newKey, value);
      store.delete(oldKey);
    }
  }

  static transformValue(store: any, key: string, transformer: (value: any) => any): void {
    if (store.has(key)) {
      const value = store.get(key);
      store.set(key, transformer(value));
    }
  }

  static addDefaultValue(store: any, key: string, defaultValue: any): void {
    if (!store.has(key)) {
      store.set(key, defaultValue);
    }
  }

  static removeDeprecatedKeys(store: any, keys: string[]): void {
    for (const key of keys) {
      if (store.has(key)) {
        store.delete(key);
      }
    }
  }

  static migrateStructure(store: any, oldPath: string, newPath: string): void {
    const value = this.getNestedValue(store, oldPath);
    if (value !== undefined) {
      this.setNestedValue(store, newPath, value);
      this.deleteNestedValue(store, oldPath);
    }
  }

  private static getNestedValue(store: any, path: string): any {
    const keys = path.split('.');
    let value = store.store || store;
    
    for (const key of keys) {
      if (value && typeof value === 'object' && key in value) {
        value = value[key];
      } else {
        return undefined;
      }
    }
    
    return value;
  }

  private static setNestedValue(store: any, path: string, value: any): void {
    const keys = path.split('.');
    const lastKey = keys.pop()!;
    const hasStoreProp = store && typeof store === 'object' && 'store' in store && store.store && typeof store.store === 'object';
    const root = hasStoreProp ? { ...store.store } : store;
    let target = root;
    
    for (const key of keys) {
      if (!(key in target) || typeof target[key] !== 'object' || target[key] === null) {
        target[key] = {};
      } else if (hasStoreProp) {
        target[key] = Array.isArray(target[key]) ? [...target[key]] : { ...target[key] };
      }
      target = target[key];
    }
    
    target[lastKey] = value;

    if (hasStoreProp) {
      store.store = root;
    }
  }

  private static deleteNestedValue(store: any, path: string): void {
    const keys = path.split('.');
    const lastKey = keys.pop()!;
    const hasStoreProp = store && typeof store === 'object' && 'store' in store && store.store && typeof store.store === 'object';
    const root = hasStoreProp ? { ...store.store } : store;
    let target = root;
    
    for (const key of keys) {
      if (!(key in target) || typeof target[key] !== 'object' || target[key] === null) {
        return;
      }
      if (hasStoreProp) {
        target[key] = Array.isArray(target[key]) ? [...target[key]] : { ...target[key] };
      }
      target = target[key];
    }
    
    delete target[lastKey];

    if (hasStoreProp) {
      store.store = root;
    }
  }
}

// Pre-built migration strategies
export class MigrationStrategies {
  static arrayToObject(array: any[], keyField: string): any {
    const result: any = {};
    for (const item of array) {
      if (item[keyField]) {
        result[item[keyField]] = item;
      }
    }
    return result;
  }

  static objectToArray(obj: any): any[] {
    return Object.entries(obj).map(([key, value]) => ({
      id: key,
      ...value
    }));
  }

  static flattenObject(obj: any, prefix = ''): any {
    const result: any = {};
    
    for (const [key, value] of Object.entries(obj)) {
      const newKey = prefix ? `${prefix}.${key}` : key;
      
      if (value && typeof value === 'object' && !Array.isArray(value)) {
        Object.assign(result, this.flattenObject(value, newKey));
      } else {
        result[newKey] = value;
      }
    }
    
    return result;
  }

  static unflattenObject(obj: any): any {
    const result: any = {};
    
    for (const [key, value] of Object.entries(obj)) {
      const keys = key.split('.');
      let current = result;
      
      for (let i = 0; i < keys.length - 1; i++) {
        if (!(keys[i] in current)) {
          current[keys[i]] = {};
        }
        current = current[keys[i]];
      }
      
      current[keys[keys.length - 1]] = value;
    }
    
    return result;
  }

  static normalizeData(data: any, schema: any): any {
    const result: any = {};
    
    for (const [key, type] of Object.entries(schema)) {
      if (key in data) {
        result[key] = this.coerceType(data[key], type as string);
      }
    }
    
    return result;
  }

  private static coerceType(value: any, type: string): any {
    switch (type) {
      case 'string':
        return String(value);
      case 'number':
        return Number(value);
      case 'boolean':
        return Boolean(value);
      case 'array':
        return Array.isArray(value) ? value : [value];
      case 'object':
        return typeof value === 'object' ? value : {};
      default:
        return value;
    }
  }
}