import * as fs from 'fs';
import * as path from 'path';
import * as os from 'os';
import { v4 as uuidv4 } from 'uuid';

// Mock electron-store before importing our store
const mockStore: any = {};
const mockGet = jest.fn((key: string) => mockStore[key]);
const mockSet = jest.fn((key: string, value: any) => {
  mockStore[key] = value;
});
const mockClear = jest.fn(() => {
  Object.keys(mockStore).forEach(key => delete mockStore[key]);
});
const mockDelete = jest.fn((key: string) => {
  delete mockStore[key];
});

jest.mock('electron-store', () => {
  return jest.fn().mockImplementation(() => ({
    get: mockGet,
    set: mockSet,
    clear: mockClear,
    delete: mockDelete,
    store: mockStore
  }));
});

// Now import after mocking
import persistenceStore from '../src/main/store/store';
import type { AppSettings, VacuumSession, ScanProfile } from '../src/main/store/schemas';

describe('Persistence Store Integration Tests', () => {
  beforeEach(() => {
    // Clear all mocks and reset store
    jest.clearAllMocks();
    mockClear();
    
    // Set default data
    mockStore.settings = {
      theme: 'system',
      autoStart: false,
      minimizeToTray: true,
      notifications: true,
      language: 'en'
    };
    mockStore.sessions = [];
    mockStore.profiles = [];
    mockStore.totalSpaceFreed = 0;
    mockStore.version = '1.0.0';
  });

  describe('Settings Management', () => {
    test('should retrieve default settings', () => {
      const settings = persistenceStore.getSettings();
      
      expect(settings).toBeDefined();
      expect(settings.theme).toBe('system');
      expect(settings.autoStart).toBe(false);
      expect(settings.minimizeToTray).toBe(true);
      expect(settings.notifications).toBe(true);
      expect(settings.language).toBe('en');
    });

    test('should update individual settings', () => {
      persistenceStore.updateSettings({ theme: 'dark' });
      
      const settings = persistenceStore.getSettings();
      expect(settings.theme).toBe('dark');
      expect(settings.autoStart).toBe(false); // Should remain unchanged
    });

    test('should update multiple settings at once', () => {
      persistenceStore.updateSettings({
        theme: 'light',
        autoStart: true,
        notifications: false
      });
      
      const settings = persistenceStore.getSettings();
      expect(settings.theme).toBe('light');
      expect(settings.autoStart).toBe(true);
      expect(settings.notifications).toBe(false);
      expect(settings.minimizeToTray).toBe(true); // Should remain unchanged
    });

    test('should handle window bounds settings', () => {
      persistenceStore.updateSettings({
        windowBounds: {
          x: 100,
          y: 100,
          width: 1280,
          height: 720
        }
      });
      
      const settings = persistenceStore.getSettings();
      expect(settings.windowBounds).toEqual({
        x: 100,
        y: 100,
        width: 1280,
        height: 720
      });
    });
  });

  describe('Session Management', () => {
    test('should add a new session', () => {
      const session: VacuumSession = {
        id: uuidv4(),
        startTime: new Date(),
        status: 'running',
        stats: {
          filesScanned: 0,
          filesDeleted: 0,
          spaceFreed: 0,
          errors: []
        }
      };

      persistenceStore.addSession(session);
      
      const sessions = persistenceStore.getSessions();
      expect(sessions).toHaveLength(1);
      expect(sessions[0].id).toBe(session.id);
      expect(sessions[0].status).toBe('running');
    });

    test('should update session in progress', () => {
      const sessionId = uuidv4();
      const session: VacuumSession = {
        id: sessionId,
        startTime: new Date(),
        status: 'running',
        stats: {
          filesScanned: 0,
          filesDeleted: 0,
          spaceFreed: 0,
          errors: []
        }
      };

      persistenceStore.addSession(session);
      
      // Update session with progress
      persistenceStore.updateSession(sessionId, {
        stats: {
          filesScanned: 150,
          filesDeleted: 25,
          spaceFreed: 1024000,
          errors: []
        }
      });

      const updatedSession = persistenceStore.getSessionById(sessionId);
      expect(updatedSession?.stats.filesScanned).toBe(150);
      expect(updatedSession?.stats.filesDeleted).toBe(25);
      expect(updatedSession?.stats.spaceFreed).toBe(1024000);
    });

    test('should complete a session and update total space freed', () => {
      const sessionId = uuidv4();
      const session: VacuumSession = {
        id: sessionId,
        startTime: new Date(),
        status: 'running',
        stats: {
          filesScanned: 200,
          filesDeleted: 50,
          spaceFreed: 5000000,
          errors: []
        }
      };

      // Initial total should be 0
      expect(persistenceStore.getTotalSpaceFreed()).toBe(0);

      persistenceStore.addSession(session);
      
      // Complete the session
      persistenceStore.updateSession(sessionId, {
        status: 'completed',
        endTime: new Date()
      });

      // Add another completed session
      const session2: VacuumSession = {
        id: uuidv4(),
        startTime: new Date(),
        endTime: new Date(),
        status: 'completed',
        stats: {
          filesScanned: 100,
          filesDeleted: 20,
          spaceFreed: 3000000,
          errors: []
        }
      };
      persistenceStore.addSession(session2);

      // Total should be updated for completed sessions
      expect(persistenceStore.getTotalSpaceFreed()).toBe(3000000);
    });

    test('should handle session with errors', () => {
      const session: VacuumSession = {
        id: uuidv4(),
        startTime: new Date(),
        status: 'error',
        stats: {
          filesScanned: 50,
          filesDeleted: 10,
          spaceFreed: 100000,
          errors: [
            'Permission denied: /protected/file.txt',
            'File not found: /missing/file.txt'
          ]
        }
      };

      persistenceStore.addSession(session);
      
      const sessions = persistenceStore.getSessions();
      expect(sessions[0].status).toBe('error');
      expect(sessions[0].stats.errors).toHaveLength(2);
      expect(sessions[0].stats.errors[0]).toContain('Permission denied');
    });

    test('should clear old sessions', () => {
      // Add sessions with different ages
      const oldDate = new Date();
      oldDate.setDate(oldDate.getDate() - 40); // 40 days old

      const recentDate = new Date();
      recentDate.setDate(recentDate.getDate() - 10); // 10 days old

      const oldSession: VacuumSession = {
        id: 'old-session',
        startTime: oldDate,
        status: 'completed',
        stats: {
          filesScanned: 100,
          filesDeleted: 20,
          spaceFreed: 1000000,
          errors: []
        }
      };

      const recentSession: VacuumSession = {
        id: 'recent-session',
        startTime: recentDate,
        status: 'completed',
        stats: {
          filesScanned: 200,
          filesDeleted: 40,
          spaceFreed: 2000000,
          errors: []
        }
      };

      persistenceStore.addSession(oldSession);
      persistenceStore.addSession(recentSession);
      
      expect(persistenceStore.getSessions()).toHaveLength(2);

      // Clear sessions older than 30 days
      persistenceStore.clearOldSessions(30);
      
      const sessions = persistenceStore.getSessions();
      expect(sessions).toHaveLength(1);
      expect(sessions[0].id).toBe('recent-session');
    });

    test('should clear all sessions', () => {
      // Add multiple sessions
      for (let i = 0; i < 5; i++) {
        persistenceStore.addSession({
          id: `session-${i}`,
          startTime: new Date(),
          status: 'completed',
          stats: {
            filesScanned: 100,
            filesDeleted: 20,
            spaceFreed: 1000000,
            errors: []
          }
        });
      }

      expect(persistenceStore.getSessions()).toHaveLength(5);

      persistenceStore.clearSessions();
      
      expect(persistenceStore.getSessions()).toHaveLength(0);
    });
  });

  describe('Profile Management', () => {
    test('should add a scan profile', () => {
      const profile: ScanProfile = {
        id: uuidv4(),
        name: 'Node Modules Cleanup',
        paths: ['/Users/test/projects'],
        fileTypes: ['node_modules', '.cache'],
        excludePatterns: ['important-project'],
        maxFileAge: 30,
        minFileSize: 1024,
        createdAt: new Date()
      };

      persistenceStore.addProfile(profile);
      
      const profiles = persistenceStore.getProfiles();
      expect(profiles).toHaveLength(1);
      expect(profiles[0].name).toBe('Node Modules Cleanup');
      expect(profiles[0].fileTypes).toContain('node_modules');
    });

    test('should update a profile', () => {
      const profileId = uuidv4();
      const profile: ScanProfile = {
        id: profileId,
        name: 'Original Name',
        paths: ['/path1'],
        fileTypes: [],
        excludePatterns: [],
        createdAt: new Date()
      };

      persistenceStore.addProfile(profile);
      
      persistenceStore.updateProfile(profileId, {
        name: 'Updated Name',
        paths: ['/path1', '/path2'],
        lastUsed: new Date()
      });

      const updatedProfile = persistenceStore.getProfileById(profileId);
      expect(updatedProfile?.name).toBe('Updated Name');
      expect(updatedProfile?.paths).toHaveLength(2);
      expect(updatedProfile?.lastUsed).toBeDefined();
    });

    test('should delete a profile', () => {
      const profile1: ScanProfile = {
        id: 'profile-1',
        name: 'Profile 1',
        paths: ['/path1'],
        fileTypes: [],
        excludePatterns: [],
        createdAt: new Date()
      };

      const profile2: ScanProfile = {
        id: 'profile-2',
        name: 'Profile 2',
        paths: ['/path2'],
        fileTypes: [],
        excludePatterns: [],
        createdAt: new Date()
      };

      persistenceStore.addProfile(profile1);
      persistenceStore.addProfile(profile2);
      
      expect(persistenceStore.getProfiles()).toHaveLength(2);

      const deleted = persistenceStore.deleteProfile('profile-1');
      expect(deleted).toBe(true);
      
      const profiles = persistenceStore.getProfiles();
      expect(profiles).toHaveLength(1);
      expect(profiles[0].id).toBe('profile-2');
    });

    test('should return false when deleting non-existent profile', () => {
      const deleted = persistenceStore.deleteProfile('non-existent');
      expect(deleted).toBe(false);
    });

    test('should get profile by ID', () => {
      const profile: ScanProfile = {
        id: 'test-profile',
        name: 'Test Profile',
        paths: ['/test'],
        fileTypes: ['*.tmp'],
        excludePatterns: [],
        createdAt: new Date()
      };

      persistenceStore.addProfile(profile);
      
      const retrieved = persistenceStore.getProfileById('test-profile');
      expect(retrieved).toBeDefined();
      expect(retrieved?.name).toBe('Test Profile');
      
      const notFound = persistenceStore.getProfileById('non-existent');
      expect(notFound).toBeUndefined();
    });
  });

  describe('Statistics and Metadata', () => {
    test('should track last scan date', () => {
      const scanDate = new Date();
      persistenceStore.setLastScanDate(scanDate);
      
      const retrieved = persistenceStore.getLastScanDate();
      expect(retrieved).toEqual(scanDate);
    });

    test('should handle undefined last scan date', () => {
      // Clear any existing date
      mockDelete('lastScanDate');
      
      const retrieved = persistenceStore.getLastScanDate();
      expect(retrieved).toBeUndefined();
    });

    test('should track cumulative space freed', () => {
      // Add completed sessions
      const session1: VacuumSession = {
        id: uuidv4(),
        startTime: new Date(),
        status: 'completed',
        stats: {
          filesScanned: 100,
          filesDeleted: 20,
          spaceFreed: 1000000,
          errors: []
        }
      };

      const session2: VacuumSession = {
        id: uuidv4(),
        startTime: new Date(),
        status: 'completed',
        stats: {
          filesScanned: 200,
          filesDeleted: 40,
          spaceFreed: 2500000,
          errors: []
        }
      };

      persistenceStore.addSession(session1);
      persistenceStore.addSession(session2);
      
      const total = persistenceStore.getTotalSpaceFreed();
      expect(total).toBe(3500000);
    });
  });

  describe('Data Export and Import', () => {
    test('should export all data', () => {
      // Add some data
      persistenceStore.updateSettings({ theme: 'dark' });
      
      const session: VacuumSession = {
        id: 'test-session',
        startTime: new Date(),
        status: 'completed',
        stats: {
          filesScanned: 100,
          filesDeleted: 20,
          spaceFreed: 1000000,
          errors: []
        }
      };
      persistenceStore.addSession(session);
      
      const profile: ScanProfile = {
        id: 'test-profile',
        name: 'Test Profile',
        paths: ['/test'],
        fileTypes: [],
        excludePatterns: [],
        createdAt: new Date()
      };
      persistenceStore.addProfile(profile);
      
      const exported = persistenceStore.exportData();
      
      expect(exported.settings.theme).toBe('dark');
      expect(exported.sessions).toHaveLength(1);
      expect(exported.profiles).toHaveLength(1);
      expect(exported.version).toBe('1.0.0');
    });

    test('should import data and overwrite existing', () => {
      const importData = {
        settings: {
          theme: 'light' as const,
          autoStart: true,
          minimizeToTray: false,
          notifications: false,
          language: 'es'
        },
        sessions: [{
          id: 'imported-session',
          startTime: new Date(),
          status: 'completed' as const,
          stats: {
            filesScanned: 500,
            filesDeleted: 100,
            spaceFreed: 5000000,
            errors: []
          }
        }],
        profiles: [{
          id: 'imported-profile',
          name: 'Imported Profile',
          paths: ['/imported'],
          fileTypes: ['*.log'],
          excludePatterns: [],
          createdAt: new Date()
        }],
        totalSpaceFreed: 10000000,
        version: '1.0.0'
      };

      persistenceStore.importData(importData);
      
      const settings = persistenceStore.getSettings();
      expect(settings.theme).toBe('light');
      expect(settings.language).toBe('es');
      
      const sessions = persistenceStore.getSessions();
      expect(sessions).toHaveLength(1);
      expect(sessions[0].id).toBe('imported-session');
      
      const profiles = persistenceStore.getProfiles();
      expect(profiles).toHaveLength(1);
      expect(profiles[0].name).toBe('Imported Profile');
      
      expect(persistenceStore.getTotalSpaceFreed()).toBe(10000000);
    });
  });

  describe('Store Reset', () => {
    test('should reset store to defaults', () => {
      // Add data
      persistenceStore.updateSettings({ theme: 'dark' });
      persistenceStore.addSession({
        id: 'test',
        startTime: new Date(),
        status: 'completed',
        stats: {
          filesScanned: 100,
          filesDeleted: 20,
          spaceFreed: 1000000,
          errors: []
        }
      });
      persistenceStore.addProfile({
        id: 'test',
        name: 'Test',
        paths: ['/test'],
        fileTypes: [],
        excludePatterns: [],
        createdAt: new Date()
      });
      
      // Reset
      persistenceStore.reset();
      
      // Verify defaults
      const settings = persistenceStore.getSettings();
      expect(settings.theme).toBe('system');
      expect(persistenceStore.getSessions()).toHaveLength(0);
      expect(persistenceStore.getProfiles()).toHaveLength(0);
      expect(persistenceStore.getTotalSpaceFreed()).toBe(0);
    });
  });

  describe('Edge Cases and Error Handling', () => {
    test('should handle updating non-existent session', () => {
      persistenceStore.updateSession('non-existent', {
        status: 'completed'
      });
      
      const session = persistenceStore.getSessionById('non-existent');
      expect(session).toBeUndefined();
    });

    test('should handle updating non-existent profile', () => {
      persistenceStore.updateProfile('non-existent', {
        name: 'New Name'
      });
      
      const profile = persistenceStore.getProfileById('non-existent');
      expect(profile).toBeUndefined();
    });

    test('should handle empty arrays gracefully', () => {
      persistenceStore.clearSessions();
      expect(persistenceStore.getSessions()).toEqual([]);
      
      persistenceStore.clearOldSessions(30);
      expect(persistenceStore.getSessions()).toEqual([]);
    });

    test('should maintain data integrity during concurrent operations', () => {
      const profiles: ScanProfile[] = [];
      
      // Simulate concurrent additions
      for (let i = 0; i < 10; i++) {
        const profile: ScanProfile = {
          id: `profile-${i}`,
          name: `Profile ${i}`,
          paths: [`/path${i}`],
          fileTypes: [],
          excludePatterns: [],
          createdAt: new Date()
        };
        profiles.push(profile);
        persistenceStore.addProfile(profile);
      }
      
      expect(persistenceStore.getProfiles()).toHaveLength(10);
      
      // Delete even numbered profiles
      for (let i = 0; i < 10; i += 2) {
        persistenceStore.deleteProfile(`profile-${i}`);
      }
      
      const remaining = persistenceStore.getProfiles();
      expect(remaining).toHaveLength(5);
      
      // Verify odd numbered profiles remain
      for (let i = 1; i < 10; i += 2) {
        const profile = persistenceStore.getProfileById(`profile-${i}`);
        expect(profile).toBeDefined();
        expect(profile?.name).toBe(`Profile ${i}`);
      }
    });
  });
});