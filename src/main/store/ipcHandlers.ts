import { ipcMain } from 'electron';
import persistenceStore from './store';
import { AppSettings, VacuumSession } from './schemas';

export function registerStoreHandlers(): void {
  // Settings handlers
  ipcMain.handle('store:get-settings', () => {
    return persistenceStore.getSettings();
  });

  ipcMain.handle('store:update-settings', (_, settings: Partial<AppSettings>) => {
    persistenceStore.updateSettings(settings);
    return persistenceStore.getSettings();
  });

  // Session handlers
  ipcMain.handle('store:get-sessions', () => {
    return persistenceStore.getSessions();
  });

  ipcMain.handle('store:add-session', (_, session: VacuumSession) => {
    persistenceStore.addSession(session);
    return true;
  });

  ipcMain.handle('store:update-session', (_, sessionId: string, updates: Partial<VacuumSession>) => {
    persistenceStore.updateSession(sessionId, updates);
    return persistenceStore.getSessionById(sessionId);
  });

  ipcMain.handle('store:get-session', (_, sessionId: string) => {
    return persistenceStore.getSessionById(sessionId);
  });

  // General handlers
  ipcMain.handle('store:get-last-scan-date', () => {
    return persistenceStore.getLastScanDate();
  });

  ipcMain.handle('store:set-last-scan-date', (_, date: Date | string) => {
    persistenceStore.setLastScanDate(date);
    return true;
  });

  ipcMain.handle('store:get-total-space-freed', () => {
    return persistenceStore.getTotalSpaceFreed();
  });

  // Cleanup handlers
  ipcMain.handle('store:clear-sessions', () => {
    persistenceStore.clearSessions();
    return true;
  });

  ipcMain.handle('store:clear-old-sessions', (_, daysToKeep: number) => {
    persistenceStore.clearOldSessions(daysToKeep);
    return true;
  });

  // Backup handlers
  ipcMain.handle('store:export-data', () => {
    return persistenceStore.exportData();
  });

  ipcMain.handle('store:import-data', (_, data) => {
    persistenceStore.importData(data);
    return true;
  });

  ipcMain.handle('store:reset', () => {
    persistenceStore.reset();
    return true;
  });
}