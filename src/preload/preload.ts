import { contextBridge, ipcRenderer, IpcRendererEvent } from 'electron';
import { IPC_CHANNELS } from '../shared/constants/ipcChannels';

// Scanner API
const scannerAPI = {
  scan: (options: any) => ipcRenderer.invoke(IPC_CHANNELS.SCANNER.SCAN, options),
  cancel: () => ipcRenderer.invoke(IPC_CHANNELS.SCANNER.CANCEL),
  filter: (results: any, filters: any) => ipcRenderer.invoke(IPC_CHANNELS.SCANNER.FILTER, results, filters),
  findDuplicates: (results: any) => ipcRenderer.invoke(IPC_CHANNELS.SCANNER.FIND_DUPLICATES, results),
  selectDirectory: () => ipcRenderer.invoke(IPC_CHANNELS.SCANNER.SELECT_DIRECTORY),
  export: (data: any, format: string) => ipcRenderer.invoke(IPC_CHANNELS.SCANNER.EXPORT, data, format),
  getStats: (results: any) => ipcRenderer.invoke(IPC_CHANNELS.SCANNER.GET_STATS, results),
  scanForNodeModules: (path: string) => ipcRenderer.invoke('scanner:scan-node-modules', path),
  deleteNodeModules: (paths: string[], permanent?: boolean) =>
    ipcRenderer.invoke('scanner:delete-node-modules', paths, permanent),
  onProgress: (callback: (data: any) => void) => {
    const listener = (_event: IpcRendererEvent, data: any) => callback(data);
    ipcRenderer.on(IPC_CHANNELS.SCANNER.PROGRESS, listener);
    return () => ipcRenderer.removeListener(IPC_CHANNELS.SCANNER.PROGRESS, listener);
  }
};

// Deletion API
const deletionAPI = {
  deleteFiles: (options: any) => ipcRenderer.invoke(IPC_CHANNELS.DELETION.DELETE_FILES, options),
  cancelOperation: () => ipcRenderer.invoke(IPC_CHANNELS.DELETION.CANCEL_OPERATION),
  recoverFiles: (paths: string[]) => ipcRenderer.invoke(IPC_CHANNELS.DELETION.RECOVER_FILES, paths),
  getRecoveryInfo: () => ipcRenderer.invoke(IPC_CHANNELS.DELETION.GET_RECOVERY_INFO),
  validatePaths: (paths: string[]) => ipcRenderer.invoke(IPC_CHANNELS.DELETION.VALIDATE_PATHS, paths),
  emptyTrash: () => ipcRenderer.invoke(IPC_CHANNELS.DELETION.EMPTY_TRASH),
  onProgress: (callback: (data: any) => void) => {
    const listener = (_event: IpcRendererEvent, data: any) => callback(data);
    ipcRenderer.on(IPC_CHANNELS.DELETION.PROGRESS, listener);
    return () => ipcRenderer.removeListener(IPC_CHANNELS.DELETION.PROGRESS, listener);
  }
};

// Persistence API
const persistenceAPI = {
  saveBackup: (backup: any) => ipcRenderer.invoke(IPC_CHANNELS.PERSISTENCE.SAVE_BACKUP, backup),
  loadBackup: (id: string) => ipcRenderer.invoke(IPC_CHANNELS.PERSISTENCE.LOAD_BACKUP, id),
  listBackups: () => ipcRenderer.invoke(IPC_CHANNELS.PERSISTENCE.LIST_BACKUPS),
  deleteBackup: (id: string) => ipcRenderer.invoke(IPC_CHANNELS.PERSISTENCE.DELETE_BACKUP, id),
  syncToLocal: (data: any) => ipcRenderer.invoke(IPC_CHANNELS.PERSISTENCE.SYNC_TO_LOCAL, data),
  loadFromSync: () => ipcRenderer.invoke(IPC_CHANNELS.PERSISTENCE.LOAD_FROM_SYNC),
  exportData: (data: any) => ipcRenderer.invoke(IPC_CHANNELS.PERSISTENCE.EXPORT_DATA, data),
  importData: () => ipcRenderer.invoke(IPC_CHANNELS.PERSISTENCE.IMPORT_DATA),
  clearAll: () => ipcRenderer.invoke(IPC_CHANNELS.PERSISTENCE.CLEAR_ALL),
  getStorageInfo: () => ipcRenderer.invoke(IPC_CHANNELS.PERSISTENCE.GET_STORAGE_INFO)
};

// Store API
const storeAPI = {
  getSettings: () => ipcRenderer.invoke('store:get-settings'),
  updateSettings: (settings: any) => ipcRenderer.invoke('store:update-settings', settings),
  getSessions: () => ipcRenderer.invoke('store:get-sessions'),
  addSession: (session: any) => ipcRenderer.invoke('store:add-session', session),
  updateSession: (sessionId: string, updates: any) =>
    ipcRenderer.invoke('store:update-session', sessionId, updates),
  getSession: (sessionId: string) => ipcRenderer.invoke('store:get-session', sessionId),
  getLastScanDate: () => ipcRenderer.invoke('store:get-last-scan-date'),
  setLastScanDate: (date: Date | string) => ipcRenderer.invoke('store:set-last-scan-date', date),
  getTotalSpaceFreed: () => ipcRenderer.invoke('store:get-total-space-freed'),
  clearSessions: () => ipcRenderer.invoke('store:clear-sessions'),
  clearOldSessions: (daysToKeep?: number) => ipcRenderer.invoke('store:clear-old-sessions', daysToKeep),
  exportData: () => ipcRenderer.invoke('store:export-data'),
  importData: (data: any) => ipcRenderer.invoke('store:import-data', data),
  reset: () => ipcRenderer.invoke('store:reset')
};

// App API
const appAPI = {
  minimize: () => ipcRenderer.invoke(IPC_CHANNELS.APP.MINIMIZE),
  maximize: () => ipcRenderer.invoke(IPC_CHANNELS.APP.MAXIMIZE),
  close: () => ipcRenderer.invoke(IPC_CHANNELS.APP.CLOSE),
  reload: () => ipcRenderer.invoke(IPC_CHANNELS.APP.RELOAD),
  toggleDevTools: () => ipcRenderer.invoke(IPC_CHANNELS.APP.TOGGLE_DEVTOOLS),
  getVersion: () => ipcRenderer.invoke(IPC_CHANNELS.APP.GET_VERSION),
  checkUpdate: () => ipcRenderer.invoke(IPC_CHANNELS.APP.CHECK_UPDATE),
  installUpdate: () => ipcRenderer.invoke(IPC_CHANNELS.APP.INSTALL_UPDATE)
};

const electronAPI = {
  scanner: scannerAPI,
  deletion: deletionAPI,
  persistence: persistenceAPI,
  store: storeAPI,
  app: appAPI,
  // Simplified API for direct access
  selectDirectory: () => ipcRenderer.invoke(IPC_CHANNELS.SCANNER.SELECT_DIRECTORY),
  scanForNodeModules: (path: string) => ipcRenderer.invoke('scanner:scan-node-modules', path),
  deleteNodeModules: (paths: string[], permanent?: boolean) =>
    ipcRenderer.invoke('scanner:delete-node-modules', paths, permanent)
};

// Expose APIs to renderer
contextBridge.exposeInMainWorld('electronAPI', electronAPI);

// Type definitions for TypeScript
export interface ElectronAPI {
  scanner: typeof scannerAPI;
  deletion: typeof deletionAPI;
  persistence: typeof persistenceAPI;
  store: typeof storeAPI;
  app: typeof appAPI;
  selectDirectory: typeof electronAPI.selectDirectory;
  scanForNodeModules: typeof electronAPI.scanForNodeModules;
  deleteNodeModules: typeof electronAPI.deleteNodeModules;
}

declare global {
  interface Window {
    electronAPI: ElectronAPI;
  }
}