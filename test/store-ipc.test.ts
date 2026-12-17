import { ipcMain, IpcMainInvokeEvent } from 'electron';
import { registerStoreHandlers } from '../src/main/store/ipcHandlers';
import persistenceStore from '../src/main/store/store';
import type { AppSettings, VacuumSession, ScanProfile } from '../src/main/store/schemas';

// Mock electron
jest.mock('electron', () => ({
  ipcMain: {
    handle: jest.fn()
  }
}));

// Mock the persistence store
jest.mock('../src/main/store/store', () => ({
  default: {
    getSettings: jest.fn(),
    updateSettings: jest.fn(),
    getSessions: jest.fn(),
    addSession: jest.fn(),
    updateSession: jest.fn(),
    getSessionById: jest.fn(),
    getProfiles: jest.fn(),
    addProfile: jest.fn(),
    updateProfile: jest.fn(),
    deleteProfile: jest.fn(),
    getProfileById: jest.fn(),
    getLastScanDate: jest.fn(),
    setLastScanDate: jest.fn(),
    getTotalSpaceFreed: jest.fn(),
    clearSessions: jest.fn(),
    clearOldSessions: jest.fn(),
    exportData: jest.fn(),
    importData: jest.fn(),
    reset: jest.fn()
  }
}));

describe('Store IPC Handlers', () => {
  let handlers: Map<string, Function>;

  beforeEach(() => {
    handlers = new Map();
    
    // Mock ipcMain.handle to capture handlers
    (ipcMain.handle as jest.Mock).mockImplementation((channel: string, handler: Function) => {
      handlers.set(channel, handler);
    });

    // Register all handlers
    registerStoreHandlers();
    
    // Clear all mocks
    jest.clearAllMocks();
  });

  describe('Settings IPC Handlers', () => {
    test('store:get-settings should return settings', async () => {
      const mockSettings: AppSettings = {
        theme: 'dark',
        autoStart: true,
        minimizeToTray: false,
        notifications: true,
        language: 'en'
      };

      (persistenceStore.getSettings as jest.Mock).mockReturnValue(mockSettings);

      const handler = handlers.get('store:get-settings');
      const result = await handler!({} as IpcMainInvokeEvent);

      expect(persistenceStore.getSettings).toHaveBeenCalled();
      expect(result).toEqual(mockSettings);
    });

    test('store:update-settings should update and return settings', async () => {
      const updates = { theme: 'light' as const };
      const updatedSettings: AppSettings = {
        theme: 'light',
        autoStart: false,
        minimizeToTray: true,
        notifications: true,
        language: 'en'
      };

      (persistenceStore.getSettings as jest.Mock).mockReturnValue(updatedSettings);

      const handler = handlers.get('store:update-settings');
      const result = await handler!({} as IpcMainInvokeEvent, updates);

      expect(persistenceStore.updateSettings).toHaveBeenCalledWith(updates);
      expect(persistenceStore.getSettings).toHaveBeenCalled();
      expect(result).toEqual(updatedSettings);
    });
  });

  describe('Session IPC Handlers', () => {
    test('store:get-sessions should return all sessions', async () => {
      const mockSessions: VacuumSession[] = [
        {
          id: 'session-1',
          startTime: new Date(),
          status: 'completed',
          stats: {
            filesScanned: 100,
            filesDeleted: 20,
            spaceFreed: 1000000,
            errors: []
          }
        }
      ];

      (persistenceStore.getSessions as jest.Mock).mockReturnValue(mockSessions);

      const handler = handlers.get('store:get-sessions');
      const result = await handler!({} as IpcMainInvokeEvent);

      expect(persistenceStore.getSessions).toHaveBeenCalled();
      expect(result).toEqual(mockSessions);
    });

    test('store:add-session should add a session', async () => {
      const newSession: VacuumSession = {
        id: 'new-session',
        startTime: new Date(),
        status: 'running',
        stats: {
          filesScanned: 0,
          filesDeleted: 0,
          spaceFreed: 0,
          errors: []
        }
      };

      const handler = handlers.get('store:add-session');
      const result = await handler!({} as IpcMainInvokeEvent, newSession);

      expect(persistenceStore.addSession).toHaveBeenCalledWith(newSession);
      expect(result).toBe(true);
    });

    test('store:update-session should update and return session', async () => {
      const sessionId = 'session-1';
      const updates = { status: 'completed' as const };
      const updatedSession: VacuumSession = {
        id: sessionId,
        startTime: new Date(),
        endTime: new Date(),
        status: 'completed',
        stats: {
          filesScanned: 100,
          filesDeleted: 20,
          spaceFreed: 1000000,
          errors: []
        }
      };

      (persistenceStore.getSessionById as jest.Mock).mockReturnValue(updatedSession);

      const handler = handlers.get('store:update-session');
      const result = await handler!({} as IpcMainInvokeEvent, sessionId, updates);

      expect(persistenceStore.updateSession).toHaveBeenCalledWith(sessionId, updates);
      expect(persistenceStore.getSessionById).toHaveBeenCalledWith(sessionId);
      expect(result).toEqual(updatedSession);
    });

    test('store:get-session should return specific session', async () => {
      const sessionId = 'session-1';
      const mockSession: VacuumSession = {
        id: sessionId,
        startTime: new Date(),
        status: 'completed',
        stats: {
          filesScanned: 100,
          filesDeleted: 20,
          spaceFreed: 1000000,
          errors: []
        }
      };

      (persistenceStore.getSessionById as jest.Mock).mockReturnValue(mockSession);

      const handler = handlers.get('store:get-session');
      const result = await handler!({} as IpcMainInvokeEvent, sessionId);

      expect(persistenceStore.getSessionById).toHaveBeenCalledWith(sessionId);
      expect(result).toEqual(mockSession);
    });
  });

  describe('Profile IPC Handlers', () => {
    test('store:get-profiles should return all profiles', async () => {
      const mockProfiles: ScanProfile[] = [
        {
          id: 'profile-1',
          name: 'Test Profile',
          paths: ['/test'],
          fileTypes: ['*.tmp'],
          excludePatterns: [],
          createdAt: new Date()
        }
      ];

      (persistenceStore.getProfiles as jest.Mock).mockReturnValue(mockProfiles);

      const handler = handlers.get('store:get-profiles');
      const result = await handler!({} as IpcMainInvokeEvent);

      expect(persistenceStore.getProfiles).toHaveBeenCalled();
      expect(result).toEqual(mockProfiles);
    });

    test('store:add-profile should add a profile', async () => {
      const newProfile: ScanProfile = {
        id: 'new-profile',
        name: 'New Profile',
        paths: ['/new'],
        fileTypes: [],
        excludePatterns: [],
        createdAt: new Date()
      };

      const handler = handlers.get('store:add-profile');
      const result = await handler!({} as IpcMainInvokeEvent, newProfile);

      expect(persistenceStore.addProfile).toHaveBeenCalledWith(newProfile);
      expect(result).toBe(true);
    });

    test('store:update-profile should update and return profile', async () => {
      const profileId = 'profile-1';
      const updates = { name: 'Updated Name' };
      const updatedProfile: ScanProfile = {
        id: profileId,
        name: 'Updated Name',
        paths: ['/test'],
        fileTypes: [],
        excludePatterns: [],
        createdAt: new Date(),
        lastUsed: new Date()
      };

      (persistenceStore.getProfileById as jest.Mock).mockReturnValue(updatedProfile);

      const handler = handlers.get('store:update-profile');
      const result = await handler!({} as IpcMainInvokeEvent, profileId, updates);

      expect(persistenceStore.updateProfile).toHaveBeenCalledWith(profileId, updates);
      expect(persistenceStore.getProfileById).toHaveBeenCalledWith(profileId);
      expect(result).toEqual(updatedProfile);
    });

    test('store:delete-profile should delete a profile', async () => {
      const profileId = 'profile-1';
      (persistenceStore.deleteProfile as jest.Mock).mockReturnValue(true);

      const handler = handlers.get('store:delete-profile');
      const result = await handler!({} as IpcMainInvokeEvent, profileId);

      expect(persistenceStore.deleteProfile).toHaveBeenCalledWith(profileId);
      expect(result).toBe(true);
    });

    test('store:get-profile should return specific profile', async () => {
      const profileId = 'profile-1';
      const mockProfile: ScanProfile = {
        id: profileId,
        name: 'Test Profile',
        paths: ['/test'],
        fileTypes: [],
        excludePatterns: [],
        createdAt: new Date()
      };

      (persistenceStore.getProfileById as jest.Mock).mockReturnValue(mockProfile);

      const handler = handlers.get('store:get-profile');
      const result = await handler!({} as IpcMainInvokeEvent, profileId);

      expect(persistenceStore.getProfileById).toHaveBeenCalledWith(profileId);
      expect(result).toEqual(mockProfile);
    });
  });

  describe('General IPC Handlers', () => {
    test('store:get-last-scan-date should return last scan date', async () => {
      const mockDate = new Date();
      (persistenceStore.getLastScanDate as jest.Mock).mockReturnValue(mockDate);

      const handler = handlers.get('store:get-last-scan-date');
      const result = await handler!({} as IpcMainInvokeEvent);

      expect(persistenceStore.getLastScanDate).toHaveBeenCalled();
      expect(result).toEqual(mockDate);
    });

    test('store:set-last-scan-date should set last scan date', async () => {
      const newDate = new Date();

      const handler = handlers.get('store:set-last-scan-date');
      const result = await handler!({} as IpcMainInvokeEvent, newDate);

      expect(persistenceStore.setLastScanDate).toHaveBeenCalledWith(newDate);
      expect(result).toBe(true);
    });

    test('store:get-total-space-freed should return total space', async () => {
      const mockTotal = 5000000;
      (persistenceStore.getTotalSpaceFreed as jest.Mock).mockReturnValue(mockTotal);

      const handler = handlers.get('store:get-total-space-freed');
      const result = await handler!({} as IpcMainInvokeEvent);

      expect(persistenceStore.getTotalSpaceFreed).toHaveBeenCalled();
      expect(result).toBe(mockTotal);
    });
  });

  describe('Cleanup IPC Handlers', () => {
    test('store:clear-sessions should clear all sessions', async () => {
      const handler = handlers.get('store:clear-sessions');
      const result = await handler!({} as IpcMainInvokeEvent);

      expect(persistenceStore.clearSessions).toHaveBeenCalled();
      expect(result).toBe(true);
    });

    test('store:clear-old-sessions should clear old sessions', async () => {
      const daysToKeep = 30;

      const handler = handlers.get('store:clear-old-sessions');
      const result = await handler!({} as IpcMainInvokeEvent, daysToKeep);

      expect(persistenceStore.clearOldSessions).toHaveBeenCalledWith(daysToKeep);
      expect(result).toBe(true);
    });
  });

  describe('Backup IPC Handlers', () => {
    test('store:export-data should export all data', async () => {
      const mockData = {
        settings: {
          theme: 'dark' as const,
          autoStart: false,
          minimizeToTray: true,
          notifications: true,
          language: 'en'
        },
        sessions: [],
        profiles: [],
        totalSpaceFreed: 0,
        version: '1.0.0'
      };

      (persistenceStore.exportData as jest.Mock).mockReturnValue(mockData);

      const handler = handlers.get('store:export-data');
      const result = await handler!({} as IpcMainInvokeEvent);

      expect(persistenceStore.exportData).toHaveBeenCalled();
      expect(result).toEqual(mockData);
    });

    test('store:import-data should import data', async () => {
      const importData = {
        settings: {
          theme: 'light' as const,
          autoStart: true,
          minimizeToTray: false,
          notifications: false,
          language: 'es'
        },
        sessions: [],
        profiles: [],
        totalSpaceFreed: 1000000,
        version: '1.0.0'
      };

      const handler = handlers.get('store:import-data');
      const result = await handler!({} as IpcMainInvokeEvent, importData);

      expect(persistenceStore.importData).toHaveBeenCalledWith(importData);
      expect(result).toBe(true);
    });

    test('store:reset should reset store', async () => {
      const handler = handlers.get('store:reset');
      const result = await handler!({} as IpcMainInvokeEvent);

      expect(persistenceStore.reset).toHaveBeenCalled();
      expect(result).toBe(true);
    });
  });

  describe('Handler Registration', () => {
    test('should register all expected handlers', () => {
      const expectedHandlers = [
        'store:get-settings',
        'store:update-settings',
        'store:get-sessions',
        'store:add-session',
        'store:update-session',
        'store:get-session',
        'store:get-profiles',
        'store:add-profile',
        'store:update-profile',
        'store:delete-profile',
        'store:get-profile',
        'store:get-last-scan-date',
        'store:set-last-scan-date',
        'store:get-total-space-freed',
        'store:clear-sessions',
        'store:clear-old-sessions',
        'store:export-data',
        'store:import-data',
        'store:reset'
      ];

      expectedHandlers.forEach(channel => {
        expect(handlers.has(channel)).toBe(true);
      });

      expect(handlers.size).toBe(expectedHandlers.length);
    });
  });
});