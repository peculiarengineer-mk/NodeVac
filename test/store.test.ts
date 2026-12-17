import { describe, it, expect, beforeEach } from '@jest/globals';
import Store from 'electron-store';
import type { StoreSchema, VacuumSession, ScanProfile } from '../src/main/store/schemas';

// Mock electron-store
jest.mock('electron-store');

describe('Persistence Store', () => {
  let store: any;
  let mockStoreData: StoreSchema;

  beforeEach(() => {
    mockStoreData = {
      settings: {
        theme: 'system',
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

    // Create mock store instance
    store = {
      get: jest.fn((key: string) => mockStoreData[key as keyof StoreSchema]),
      set: jest.fn((key: string, value: any) => {
        mockStoreData[key as keyof StoreSchema] = value;
      }),
      clear: jest.fn(() => {
        mockStoreData = {
          settings: {
            theme: 'system',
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
      }),
      store: mockStoreData
    };

    (Store as jest.MockedClass<typeof Store>).mockImplementation(() => store);
  });

  describe('Settings Operations', () => {
    it('should get default settings', () => {
      const settings = store.get('settings');
      expect(settings).toEqual({
        theme: 'system',
        autoStart: false,
        minimizeToTray: true,
        notifications: true,
        language: 'en'
      });
    });

    it('should update settings', () => {
      const currentSettings = store.get('settings');
      const updatedSettings = { ...currentSettings, theme: 'dark' };
      store.set('settings', updatedSettings);
      
      expect(store.get('settings').theme).toBe('dark');
    });
  });

  describe('Session Operations', () => {
    it('should add a new session', () => {
      const session: VacuumSession = {
        id: 'test-session-1',
        startTime: new Date(),
        status: 'running',
        stats: {
          filesScanned: 100,
          filesDeleted: 0,
          spaceFreed: 0,
          errors: []
        }
      };

      const sessions = store.get('sessions');
      sessions.push(session);
      store.set('sessions', sessions);

      expect(store.get('sessions')).toHaveLength(1);
      expect(store.get('sessions')[0].id).toBe('test-session-1');
    });

    it('should update session status', () => {
      const session: VacuumSession = {
        id: 'test-session-2',
        startTime: new Date(),
        status: 'running',
        stats: {
          filesScanned: 200,
          filesDeleted: 50,
          spaceFreed: 1024000,
          errors: []
        }
      };

      const sessions = [session];
      store.set('sessions', sessions);

      // Update session
      const updatedSessions = store.get('sessions');
      updatedSessions[0].status = 'completed';
      updatedSessions[0].endTime = new Date();
      store.set('sessions', updatedSessions);

      expect(store.get('sessions')[0].status).toBe('completed');
      expect(store.get('sessions')[0].endTime).toBeDefined();
    });
  });

  describe('Profile Operations', () => {
    it('should add a new profile', () => {
      const profile: ScanProfile = {
        id: 'profile-1',
        name: 'Node Modules Cleanup',
        paths: ['/Users/test/projects'],
        fileTypes: ['node_modules'],
        excludePatterns: ['*.important'],
        createdAt: new Date()
      };

      const profiles = store.get('profiles');
      profiles.push(profile);
      store.set('profiles', profiles);

      expect(store.get('profiles')).toHaveLength(1);
      expect(store.get('profiles')[0].name).toBe('Node Modules Cleanup');
    });

    it('should delete a profile', () => {
      const profiles: ScanProfile[] = [
        {
          id: 'profile-1',
          name: 'Profile 1',
          paths: ['/path1'],
          fileTypes: [],
          excludePatterns: [],
          createdAt: new Date()
        },
        {
          id: 'profile-2',
          name: 'Profile 2',
          paths: ['/path2'],
          fileTypes: [],
          excludePatterns: [],
          createdAt: new Date()
        }
      ];

      store.set('profiles', profiles);
      
      // Delete profile-1
      const filtered = store.get('profiles').filter((p: ScanProfile) => p.id !== 'profile-1');
      store.set('profiles', filtered);

      expect(store.get('profiles')).toHaveLength(1);
      expect(store.get('profiles')[0].id).toBe('profile-2');
    });
  });

  describe('Statistics Operations', () => {
    it('should track total space freed', () => {
      store.set('totalSpaceFreed', 5000000);
      expect(store.get('totalSpaceFreed')).toBe(5000000);
    });

    it('should update last scan date', () => {
      const scanDate = new Date().toISOString();
      store.set('lastScanDate', scanDate);
      expect(store.get('lastScanDate')).toBe(scanDate);
    });
  });

  describe('Store Reset', () => {
    it('should reset store to defaults', () => {
      // Add some data
      const profiles: ScanProfile[] = [{
        id: 'test',
        name: 'Test Profile',
        paths: ['/test'],
        fileTypes: [],
        excludePatterns: [],
        createdAt: new Date()
      }];
      store.set('profiles', profiles);
      store.set('totalSpaceFreed', 1000000);

      // Reset
      store.clear();

      // Verify defaults
      expect(store.store.profiles).toEqual([]);
      expect(store.store.totalSpaceFreed).toBe(0);
      expect(store.store.version).toBe('1.0.0');
    });
  });
});