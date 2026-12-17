import '@testing-library/jest-dom';
import { cleanup } from '@testing-library/react';
import { afterEach, vi } from 'vitest';

// Cleanup after each test
afterEach(() => {
  cleanup();
});

// Mock electron APIs
global.electronAPI = {
  scanner: {
    scan: vi.fn(),
    cancel: vi.fn(),
    filter: vi.fn(),
    findDuplicates: vi.fn(),
    selectDirectory: vi.fn(),
    export: vi.fn(),
    getStats: vi.fn(),
    onProgress: vi.fn()
  },
  deletion: {
    deleteFiles: vi.fn(),
    cancelOperation: vi.fn(),
    recoverFiles: vi.fn(),
    getRecoveryInfo: vi.fn(),
    validatePaths: vi.fn(),
    emptyTrash: vi.fn(),
    onProgress: vi.fn()
  },
  persistence: {
    saveBackup: vi.fn(),
    loadBackup: vi.fn(),
    listBackups: vi.fn(),
    deleteBackup: vi.fn(),
    syncToLocal: vi.fn(),
    loadFromSync: vi.fn(),
    exportData: vi.fn(),
    importData: vi.fn(),
    clearAll: vi.fn(),
    getStorageInfo: vi.fn()
  },
  app: {
    minimize: vi.fn(),
    maximize: vi.fn(),
    close: vi.fn(),
    reload: vi.fn(),
    toggleDevTools: vi.fn(),
    getVersion: vi.fn(),
    checkUpdate: vi.fn(),
    installUpdate: vi.fn()
  }
};

// Mock matchMedia
Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: vi.fn().mockImplementation(query => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn()
  }))
});