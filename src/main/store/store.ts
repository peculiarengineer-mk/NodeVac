import Store from 'electron-store';
import { StoreSchema, defaultStoreData, AppSettings, VacuumSession } from './schemas';

interface TypedStore<T> {
  get<K extends keyof T>(key: K): T[K];
  set<K extends keyof T>(key: K, value: T[K]): void;
  set(object: Partial<T>): void;
  clear(): void;
  store: T;
}

class PersistenceStore {
  private store: TypedStore<StoreSchema>;

  constructor() {
    this.store = new Store<StoreSchema>({
      name: 'nodevac-data',
      defaults: defaultStoreData,
      schema: {
        settings: { type: 'object' },
        sessions: { type: 'array' },
        lastScanDate: { type: 'string' },
        totalSpaceFreed: { type: 'number' },
        version: { type: 'string' }
      },
      migrations: {
        '1.0.0': (store: TypedStore<StoreSchema>) => {
          store.set('version', '1.0.0');
        }
      }
    }) as unknown as TypedStore<StoreSchema>;
  }

  // Settings operations
  getSettings(): AppSettings {
    return this.store.get('settings');
  }

  updateSettings(settings: Partial<AppSettings>): void {
    const current = this.getSettings();
    this.store.set('settings', { ...current, ...settings });
  }

  // Session operations
  getSessions(): VacuumSession[] {
    return this.store.get('sessions');
  }

  addSession(session: VacuumSession): void {
    const sessions = this.getSessions();
    sessions.push(session);
    this.store.set('sessions', sessions);
    
    // Update total space freed if session completed
    if (session.status === 'completed') {
      const currentTotal = this.store.get('totalSpaceFreed') || 0;
      const freed = Number(session.stats?.spaceFreed);
      const safeFreed = Number.isFinite(freed) ? freed : 0;
      this.store.set('totalSpaceFreed', currentTotal + safeFreed);
    }
  }

  updateSession(sessionId: string, updates: Partial<VacuumSession>): void {
    const sessions = this.getSessions();
    const index = sessions.findIndex(s => s.id === sessionId);
    
    if (index !== -1) {
      const previous = sessions[index];
      const updated: VacuumSession = { ...previous, ...updates };
      sessions[index] = updated;
      this.store.set('sessions', sessions);

      if (previous.status !== 'completed' && updated.status === 'completed') {
        const currentTotal = this.store.get('totalSpaceFreed') || 0;
        const freed = Number(updated.stats?.spaceFreed);
        const safeFreed = Number.isFinite(freed) ? freed : 0;
        this.store.set('totalSpaceFreed', currentTotal + safeFreed);
      }
    }
  }

  getSessionById(sessionId: string): VacuumSession | undefined {
    return this.getSessions().find(s => s.id === sessionId);
  }

  // General operations
  getLastScanDate(): string | undefined {
    return this.store.get('lastScanDate');
  }

  setLastScanDate(date: Date | string): void {
    const parsed = date instanceof Date ? date : new Date(date);
    if (Number.isNaN(parsed.getTime())) {
      return;
    }
    this.store.set('lastScanDate', parsed.toISOString());
  }

  getTotalSpaceFreed(): number {
    return this.store.get('totalSpaceFreed');
  }

  // Cleanup operations
  clearSessions(): void {
    this.store.set('sessions', []);
  }

  clearOldSessions(daysToKeep: number = 30): void {
    if (!Number.isFinite(daysToKeep) || daysToKeep < 0) {
      return;
    }

    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - daysToKeep);
    
    const sessions = this.getSessions().filter(session => {
      const sessionDate = new Date(session.startTime);
      return sessionDate > cutoffDate;
    });
    
    this.store.set('sessions', sessions);
  }

  // Reset store
  reset(): void {
    this.store.clear();
    this.store.set(defaultStoreData);
  }

  // Export/Import for backup
  exportData(): StoreSchema {
    return this.store.store;
  }

  importData(data: StoreSchema): void {
    this.store.store = data;
  }
}

export const persistenceStore = new PersistenceStore();
export default persistenceStore;