import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface QueueItem {
  path: string;
  type: 'file' | 'directory';
  size: number;
  addedAt: Date;
  priority: 'low' | 'normal' | 'high';
}

interface SafetySettings {
  confirmBeforeDelete: boolean;
  moveToTrash: boolean;
  createBackup: boolean;
  backupLocation: string;
  retentionDays: number;
  protectedPaths: string[];
  skipSystemFiles: boolean;
  maxBatchSize: number;
}

interface RecoverableItem {
  path: string;
  originalPath: string;
  type: 'file' | 'directory';
  size: number;
  deletedAt: Date;
  backupLocation: string;
  isRecoverable: boolean;
}

interface HistoryItem {
  id: string;
  path: string;
  type: 'file' | 'directory';
  size: number;
  deletedAt: Date;
  status: 'success' | 'failed' | 'recovered';
  reason?: string;
  recoverable: boolean;
}

interface DeletionState {
  queue: QueueItem[];
  safetySettings: SafetySettings;
  history: HistoryItem[];
  isDeleting: boolean;
  recoveryInfo: {
    available: RecoverableItem[];
    totalSize: number;
    oldestBackup: Date | null;
  };
  
  // Actions
  setQueueItems: (items: QueueItem[]) => void;
  addToQueue: (items: QueueItem[]) => void;
  removeFromQueue: (paths: string[]) => void;
  clearQueue: () => void;
  updateSafetySettings: (settings: Partial<SafetySettings>) => void;
  setDeleting: (isDeleting: boolean) => void;
  addToHistory: (item: HistoryItem) => void;
  updateRecoveryInfo: (info: DeletionState['recoveryInfo']) => void;
}

export const useDeletionStore = create<DeletionState>()(
  persist(
    (set) => ({
      queue: [],
      safetySettings: {
        confirmBeforeDelete: true,
        moveToTrash: true,
        createBackup: false,
        backupLocation: '',
        retentionDays: 30,
        protectedPaths: [],
        skipSystemFiles: true,
        maxBatchSize: 100
      },
      history: [],
      isDeleting: false,
      recoveryInfo: {
        available: [],
        totalSize: 0,
        oldestBackup: null
      },

      setQueueItems: (items) => set({ queue: items }),
      
      addToQueue: (items) => set((state) => ({
        queue: [...state.queue, ...items]
      })),
      
      removeFromQueue: (paths) => set((state) => ({
        queue: state.queue.filter(item => !paths.includes(item.path))
      })),
      
      clearQueue: () => set({ queue: [] }),
      
      updateSafetySettings: (settings) => set((state) => ({
        safetySettings: { ...state.safetySettings, ...settings }
      })),
      
      setDeleting: (isDeleting) => set({ isDeleting }),
      
      addToHistory: (item) => set((state) => ({
        history: [item, ...state.history].slice(0, 1000) // Keep last 1000 items
      })),
      
      updateRecoveryInfo: (info) => set({ recoveryInfo: info })
    }),
    {
      name: 'deletion-store',
      partialize: (state) => ({
        safetySettings: state.safetySettings,
        history: state.history.slice(0, 100) // Only persist last 100 history items
      })
    }
  )
);