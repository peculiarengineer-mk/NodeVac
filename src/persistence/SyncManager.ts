import { promises as fs } from 'fs';
import path from 'path';
import crypto from 'crypto';
import { SyncOptions } from './types';
import { PersistenceAgent } from './PersistenceAgent';

export interface SyncState {
  lastSync: Date;
  localHash: string;
  remoteHash: string;
  conflicts: ConflictRecord[];
  syncInProgress: boolean;
}

export interface ConflictRecord {
  key: string;
  localValue: any;
  remoteValue: any;
  timestamp: Date;
  resolved: boolean;
}

export class SyncManager<T = any> {
  private localStore: PersistenceAgent<T>;
  private syncPath: string;
  private syncOptions: SyncOptions;
  private syncState: SyncState;
  private syncInterval?: NodeJS.Timeout;
  private syncCallbacks: Set<(state: SyncState) => void>;

  constructor(
    localStore: PersistenceAgent<T>,
    syncPath: string,
    options: SyncOptions = {}
  ) {
    this.localStore = localStore;
    this.syncPath = syncPath;
    this.syncOptions = {
      interval: options.interval || 60000, // 1 minute default
      conflictResolution: options.conflictResolution || 'merge',
      autoSync: options.autoSync !== false,
      ...options
    };

    this.syncState = {
      lastSync: new Date(0),
      localHash: '',
      remoteHash: '',
      conflicts: [],
      syncInProgress: false
    };

    this.syncCallbacks = new Set();

    if (this.syncOptions.autoSync) {
      this.startAutoSync();
    }
  }

  async sync(): Promise<SyncState> {
    if (this.syncState.syncInProgress) {
      throw new Error('Sync already in progress');
    }

    this.syncState.syncInProgress = true;
    this.notifyCallbacks();

    try {
      // Ensure sync directory exists
      await fs.mkdir(this.syncPath, { recursive: true });

      // Get current data
      const localData = this.getLocalData();
      const localHash = this.calculateHash(localData);

      // Check for remote data
      const remotePath = path.join(this.syncPath, 'data.json');
      const remoteExists = await this.fileExists(remotePath);

      if (!remoteExists) {
        // First sync - push local to remote
        await this.pushToRemote(localData);
        this.syncState.remoteHash = localHash;
      } else {
        // Load remote data
        const remoteData = await this.loadRemoteData();
        const remoteHash = this.calculateHash(remoteData);

        // Check if sync needed
        if (localHash === remoteHash) {
          console.log('Data already in sync');
        } else {
          // Perform sync based on strategy
          await this.performSync(localData, remoteData);
        }
      }

      this.syncState.lastSync = new Date();
      this.syncState.localHash = localHash;
      this.syncState.syncInProgress = false;
      
      await this.saveSyncState();
      this.notifyCallbacks();

      return this.syncState;

    } catch (error) {
      this.syncState.syncInProgress = false;
      this.notifyCallbacks();
      throw error;
    }
  }

  private async performSync(localData: any, remoteData: any): Promise<void> {
    switch (this.syncOptions.conflictResolution) {
      case 'local':
        await this.pushToRemote(localData);
        break;
        
      case 'remote':
        await this.pullFromRemote(remoteData);
        break;
        
      case 'merge':
        await this.mergeData(localData, remoteData);
        break;
        
      case 'manual':
        await this.detectConflicts(localData, remoteData);
        break;
        
      default:
        throw new Error(`Unknown conflict resolution strategy: ${this.syncOptions.conflictResolution}`);
    }
  }

  private async mergeData(localData: any, remoteData: any): Promise<void> {
    const merged: any = {};
    const conflicts: ConflictRecord[] = [];

    // Get all keys
    const allKeys = new Set([
      ...Object.keys(localData),
      ...Object.keys(remoteData)
    ]);

    for (const key of allKeys) {
      const localValue = localData[key];
      const remoteValue = remoteData[key];

      if (localValue === undefined) {
        // Only in remote
        merged[key] = remoteValue;
      } else if (remoteValue === undefined) {
        // Only in local
        merged[key] = localValue;
      } else if (JSON.stringify(localValue) === JSON.stringify(remoteValue)) {
        // Same value
        merged[key] = localValue;
      } else {
        // Conflict - use merge strategy
        const mergedValue = this.mergeValues(localValue, remoteValue);
        
        if (mergedValue !== undefined) {
          merged[key] = mergedValue;
        } else {
          // Cannot auto-merge, record conflict
          conflicts.push({
            key,
            localValue,
            remoteValue,
            timestamp: new Date(),
            resolved: false
          });
          
          // Default to local value
          merged[key] = localValue;
        }
      }
    }

    // Update both local and remote
    await this.updateLocalData(merged);
    await this.pushToRemote(merged);

    if (conflicts.length > 0) {
      this.syncState.conflicts = conflicts;
      console.warn(`${conflicts.length} conflicts detected during merge`);
    }
  }

  private mergeValues(localValue: any, remoteValue: any): any {
    // Try to intelligently merge values
    if (Array.isArray(localValue) && Array.isArray(remoteValue)) {
      // Merge arrays by combining unique values
      return [...new Set([...localValue, ...remoteValue])];
    }
    
    if (typeof localValue === 'object' && typeof remoteValue === 'object' &&
        localValue !== null && remoteValue !== null &&
        !Array.isArray(localValue) && !Array.isArray(remoteValue)) {
      // Merge objects recursively
      return { ...remoteValue, ...localValue };
    }
    
    // Cannot auto-merge
    return undefined;
  }

  private async detectConflicts(localData: any, remoteData: any): Promise<void> {
    const conflicts: ConflictRecord[] = [];

    for (const key of Object.keys(localData)) {
      if (key in remoteData) {
        const localValue = localData[key];
        const remoteValue = remoteData[key];
        
        if (JSON.stringify(localValue) !== JSON.stringify(remoteValue)) {
          conflicts.push({
            key,
            localValue,
            remoteValue,
            timestamp: new Date(),
            resolved: false
          });
        }
      }
    }

    this.syncState.conflicts = conflicts;
    
    if (conflicts.length > 0) {
      console.log(`${conflicts.length} conflicts detected. Manual resolution required.`);
    }
  }

  async resolveConflict(key: string, useLocal: boolean): Promise<void> {
    const conflict = this.syncState.conflicts.find(c => c.key === key && !c.resolved);
    
    if (!conflict) {
      throw new Error(`No unresolved conflict found for key: ${key}`);
    }

    const value = useLocal ? conflict.localValue : conflict.remoteValue;
    
    // Update both local and remote
    this.localStore.set(key as keyof T, value);
    
    const remoteData = await this.loadRemoteData();
    remoteData[key] = value;
    await this.pushToRemote(remoteData);

    conflict.resolved = true;
    await this.saveSyncState();
  }

  async resolveAllConflicts(useLocal: boolean): Promise<void> {
    const unresolvedConflicts = this.syncState.conflicts.filter(c => !c.resolved);
    
    for (const conflict of unresolvedConflicts) {
      await this.resolveConflict(conflict.key, useLocal);
    }
  }

  private async pushToRemote(data: any): Promise<void> {
    const remotePath = path.join(this.syncPath, 'data.json');
    const metaPath = path.join(this.syncPath, 'meta.json');

    await fs.writeFile(remotePath, JSON.stringify(data, null, 2));
    
    // Write metadata
    await fs.writeFile(metaPath, JSON.stringify({
      lastSync: new Date(),
      hash: this.calculateHash(data),
      version: process.env.npm_package_version || '1.0.0'
    }, null, 2));
  }

  private async pullFromRemote(data: any): Promise<void> {
    await this.updateLocalData(data);
  }

  private async loadRemoteData(): Promise<any> {
    const remotePath = path.join(this.syncPath, 'data.json');
    const content = await fs.readFile(remotePath, 'utf-8');
    return JSON.parse(content);
  }

  private getLocalData(): any {
    // Get all data from local store
    return (this.localStore as any).store.store;
  }

  private async updateLocalData(data: any): Promise<void> {
    // Clear and update local store
    this.localStore.clear();
    
    for (const [key, value] of Object.entries(data)) {
      this.localStore.set(key as keyof T, value);
    }
  }

  private calculateHash(data: any): string {
    const content = JSON.stringify(data);
    return crypto.createHash('sha256').update(content).digest('hex');
  }

  private async fileExists(filePath: string): Promise<boolean> {
    try {
      await fs.access(filePath);
      return true;
    } catch {
      return false;
    }
  }

  private async saveSyncState(): Promise<void> {
    const statePath = path.join(this.syncPath, 'sync-state.json');
    await fs.writeFile(statePath, JSON.stringify(this.syncState, null, 2));
  }

  private async loadSyncState(): Promise<void> {
    const statePath = path.join(this.syncPath, 'sync-state.json');
    
    if (await this.fileExists(statePath)) {
      const content = await fs.readFile(statePath, 'utf-8');
      const state = JSON.parse(content);
      
      this.syncState = {
        ...state,
        lastSync: new Date(state.lastSync),
        conflicts: state.conflicts.map((c: any) => ({
          ...c,
          timestamp: new Date(c.timestamp)
        }))
      };
    }
  }

  startAutoSync(): void {
    if (this.syncInterval) {
      return;
    }

    this.syncInterval = setInterval(async () => {
      try {
        await this.sync();
      } catch (error) {
        console.error('Auto-sync failed:', error);
      }
    }, this.syncOptions.interval);

    // Initial sync
    this.sync().catch(console.error);
  }

  stopAutoSync(): void {
    if (this.syncInterval) {
      clearInterval(this.syncInterval);
      this.syncInterval = undefined;
    }
  }

  onSyncStateChange(callback: (state: SyncState) => void): () => void {
    this.syncCallbacks.add(callback);
    
    return () => {
      this.syncCallbacks.delete(callback);
    };
  }

  private notifyCallbacks(): void {
    for (const callback of this.syncCallbacks) {
      try {
        callback(this.syncState);
      } catch (error) {
        console.error('Sync callback error:', error);
      }
    }
  }

  getSyncState(): SyncState {
    return { ...this.syncState };
  }

  getConflicts(): ConflictRecord[] {
    return this.syncState.conflicts.filter(c => !c.resolved);
  }

  async forceSync(direction: 'push' | 'pull'): Promise<void> {
    if (direction === 'push') {
      const localData = this.getLocalData();
      await this.pushToRemote(localData);
    } else {
      const remoteData = await this.loadRemoteData();
      await this.pullFromRemote(remoteData);
    }
    
    await this.sync();
  }

  destroy(): void {
    this.stopAutoSync();
    this.syncCallbacks.clear();
  }
}