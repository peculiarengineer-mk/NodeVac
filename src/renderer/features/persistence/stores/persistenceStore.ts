import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface SavedState {
  id: string;
  name: string;
  description: string;
  data: any;
  createdAt: Date;
  updatedAt: Date;
  tags: string[];
  size: number;
}

interface SyncConfig {
  enabled: boolean;
  autoSync: boolean;
  interval: number;
  provider: 'local' | 'cloud' | 'custom';
  endpoint?: string;
  apiKey?: string;
  lastSync?: Date;
  conflictResolution: 'local' | 'remote' | 'merge' | 'ask';
}

interface Backup {
  id: string;
  name: string;
  timestamp: Date;
  size: number;
  type: 'manual' | 'auto' | 'scheduled';
  description?: string;
}

interface Session {
  id: string;
  startTime: Date;
  endTime?: Date;
  duration: number;
  actions: number;
  status: 'active' | 'paused' | 'completed';
  metadata: {
    scans?: number;
    deletions?: number;
    exports?: number;
    imports?: number;
  };
}

interface PersistenceState {
  states: SavedState[];
  syncConfig: SyncConfig;
  backups: Backup[];
  sessions: Session[];
  isSyncing: boolean;
  lastSyncTime: Date | null;
  currentSession: Session | null;

  // Actions
  addState: (state: Omit<SavedState, 'id' | 'createdAt' | 'updatedAt'>) => void;
  updateState: (id: string, updates: Partial<SavedState>) => void;
  removeState: (id: string) => void;
  setSyncConfig: (config: Partial<SyncConfig>) => void;
  addBackup: (backup: Omit<Backup, 'id' | 'timestamp'>) => void;
  removeBackup: (id: string) => void;
  startSession: () => void;
  endSession: () => void;
  updateSessionMetadata: (metadata: Partial<Session['metadata']>) => void;
  setSyncing: (isSyncing: boolean) => void;
  setLastSyncTime: (time: Date) => void;
}

export const usePersistenceStore = create<PersistenceState>()(
  persist(
    (set, get) => ({
      states: [],
      syncConfig: {
        enabled: false,
        autoSync: false,
        interval: 30,
        provider: 'local',
        conflictResolution: 'ask'
      },
      backups: [],
      sessions: [],
      isSyncing: false,
      lastSyncTime: null,
      currentSession: null,

      addState: (state) => set((prev) => ({
        states: [...prev.states, {
          ...state,
          id: crypto.randomUUID(),
          createdAt: new Date(),
          updatedAt: new Date()
        }]
      })),

      updateState: (id, updates) => set((prev) => ({
        states: prev.states.map(s => 
          s.id === id ? { ...s, ...updates, updatedAt: new Date() } : s
        )
      })),

      removeState: (id) => set((prev) => ({
        states: prev.states.filter(s => s.id !== id)
      })),

      setSyncConfig: (config) => set((prev) => ({
        syncConfig: { ...prev.syncConfig, ...config }
      })),

      addBackup: (backup) => set((prev) => ({
        backups: [...prev.backups, {
          ...backup,
          id: crypto.randomUUID(),
          timestamp: new Date()
        }]
      })),

      removeBackup: (id) => set((prev) => ({
        backups: prev.backups.filter(b => b.id !== id)
      })),

      startSession: () => {
        const session: Session = {
          id: crypto.randomUUID(),
          startTime: new Date(),
          duration: 0,
          actions: 0,
          status: 'active',
          metadata: {}
        };
        set({ currentSession: session });
      },

      endSession: () => set((prev) => {
        if (!prev.currentSession) return prev;
        
        const endedSession = {
          ...prev.currentSession,
          endTime: new Date(),
          status: 'completed' as const,
          duration: Math.floor((new Date().getTime() - new Date(prev.currentSession.startTime).getTime()) / 1000)
        };

        return {
          sessions: [...prev.sessions, endedSession],
          currentSession: null
        };
      }),

      updateSessionMetadata: (metadata) => set((prev) => {
        if (!prev.currentSession) return prev;
        
        return {
          currentSession: {
            ...prev.currentSession,
            metadata: { ...prev.currentSession.metadata, ...metadata },
            actions: prev.currentSession.actions + 1
          }
        };
      }),

      setSyncing: (isSyncing) => set({ isSyncing }),
      
      setLastSyncTime: (time) => set({ lastSyncTime: time })
    }),
    {
      name: 'persistence-store',
      partialize: (state) => ({
        states: state.states,
        syncConfig: state.syncConfig,
        backups: state.backups.slice(-10), // Keep last 10 backups
        sessions: state.sessions.slice(-50) // Keep last 50 sessions
      })
    }
  )
);