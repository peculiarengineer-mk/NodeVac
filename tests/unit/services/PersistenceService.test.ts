import { describe, it, expect, beforeEach, vi } from 'vitest';
import { PersistenceService } from '@/core/services/persistence/PersistenceService';
import fs from 'fs-extra';

vi.mock('fs-extra');

describe('PersistenceService', () => {
  let persistenceService: PersistenceService;

  beforeEach(() => {
    persistenceService = new PersistenceService();
    vi.clearAllMocks();
  });

  describe('saveBackup', () => {
    it('should save backup with metadata', async () => {
      const backupId = 'test-backup-123';
      const data = { test: 'data' };

      vi.mocked(fs.writeJson).mockResolvedValue(undefined);

      await persistenceService.saveBackup(backupId, data);

      expect(fs.writeJson).toHaveBeenCalled();
      expect(fs.writeJson).toHaveBeenCalledWith(
        expect.stringContaining(backupId),
        expect.objectContaining({
          id: backupId,
          data
        }),
        expect.any(Object)
      );
    });
  });

  describe('loadBackup', () => {
    it('should load backup by id', async () => {
      const backupId = 'test-backup-123';
      const mockData = {
        id: backupId,
        data: { test: 'data' },
        timestamp: new Date().toISOString()
      };

      vi.mocked(fs.readJson).mockResolvedValue(mockData);

      const result = await persistenceService.loadBackup(backupId);

      expect(result).toEqual(mockData);
      expect(fs.readJson).toHaveBeenCalledWith(
        expect.stringContaining(backupId)
      );
    });

    it('should throw if backup not found', async () => {
      const backupId = 'nonexistent';

      vi.mocked(fs.readJson).mockRejectedValue(new Error('File not found'));

      await expect(persistenceService.loadBackup(backupId)).rejects.toThrow();
    });
  });

  describe('listBackups', () => {
    it('should return list of available backups', async () => {
      const mockFiles = ['backup1.json', 'backup2.json', 'not-a-backup.txt'];

      vi.mocked(fs.readdir).mockResolvedValue(mockFiles as any);
      vi.mocked(fs.readJson).mockImplementation(async (path) => ({
        id: path.includes('backup1') ? 'backup1' : 'backup2',
        name: path.includes('backup1') ? 'Backup 1' : 'Backup 2',
        timestamp: new Date().toISOString()
      }));

      const backups = await persistenceService.listBackups();

      expect(backups).toHaveLength(2);
      expect(backups[0].id).toBe('backup1');
      expect(backups[1].id).toBe('backup2');
    });
  });

  describe('sync', () => {
    it('should sync data to specified provider', async () => {
      const data = { test: 'sync-data' };
      const provider = 'local';

      vi.mocked(fs.writeJson).mockResolvedValue(undefined);

      await persistenceService.sync(data, provider);

      expect(fs.writeJson).toHaveBeenCalled();
    });

    it('should handle sync conflicts', async () => {
      const localData = { version: 1, data: 'local' };
      const remoteData = { version: 2, data: 'remote' };

      vi.mocked(fs.readJson).mockResolvedValue(remoteData);

      const result = await persistenceService.resolveConflict(
        localData,
        remoteData,
        'remote'
      );

      expect(result).toEqual(remoteData);
    });
  });

  describe('clearAll', () => {
    it('should clear all persistence data', async () => {
      vi.mocked(fs.emptyDir).mockResolvedValue(undefined);

      await persistenceService.clearAll();

      expect(fs.emptyDir).toHaveBeenCalled();
    });
  });
});