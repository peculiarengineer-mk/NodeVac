import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import { DeletionService } from '@/core/services/deletion/DeletionService';
import fs from 'fs-extra';

vi.mock('fs-extra');

describe('DeletionService', () => {
  let deletionService: DeletionService;

  beforeEach(() => {
    deletionService = new DeletionService();
    vi.clearAllMocks();
  });

  describe('delete', () => {
    it('should delete a file successfully', async () => {
      const filePath = '/test/file.txt';
      vi.mocked(fs.remove).mockResolvedValue(undefined);

      await deletionService.delete(filePath);

      expect(fs.remove).toHaveBeenCalledWith(filePath);
    });

    it('should throw error if deletion fails', async () => {
      const filePath = '/test/file.txt';
      const error = new Error('Permission denied');
      vi.mocked(fs.remove).mockRejectedValue(error);

      await expect(deletionService.delete(filePath)).rejects.toThrow('Permission denied');
    });
  });

  describe('validatePaths', () => {
    it('should validate existing paths', async () => {
      const paths = ['/test/file1.txt', '/test/file2.txt'];
      
      vi.mocked(fs.pathExists).mockResolvedValue(true);
      vi.mocked(fs.stat).mockResolvedValue({
        isFile: () => true,
        isDirectory: () => false,
        size: 1000
      } as any);

      const validation = await deletionService.validatePaths(paths);

      expect(validation.valid).toHaveLength(2);
      expect(validation.invalid).toHaveLength(0);
    });

    it('should identify invalid paths', async () => {
      const paths = ['/test/exists.txt', '/test/notexists.txt'];
      
      vi.mocked(fs.pathExists)
        .mockResolvedValueOnce(true)
        .mockResolvedValueOnce(false);

      const validation = await deletionService.validatePaths(paths);

      expect(validation.valid).toHaveLength(1);
      expect(validation.invalid).toHaveLength(1);
    });

    it('should identify protected paths', async () => {
      const paths = ['/System/Library/file.txt', '/normal/file.txt'];
      
      vi.mocked(fs.pathExists).mockResolvedValue(true);

      const validation = await deletionService.validatePaths(paths);

      expect(validation.protected).toHaveLength(1);
      expect(validation.protected[0]).toContain('/System');
    });
  });

  describe('createBackup', () => {
    it('should create backup before deletion', async () => {
      const source = '/test/file.txt';
      const backup = '/backup/file.txt';

      vi.mocked(fs.copy).mockResolvedValue(undefined);
      vi.mocked(fs.ensureDir).mockResolvedValue(undefined);

      await deletionService.createBackup(source, backup);

      expect(fs.ensureDir).toHaveBeenCalled();
      expect(fs.copy).toHaveBeenCalledWith(source, backup);
    });
  });

  describe('recover', () => {
    it('should recover file from backup', async () => {
      const backupPath = '/backup/file.txt';
      const originalPath = '/original/file.txt';

      vi.mocked(fs.pathExists).mockResolvedValue(true);
      vi.mocked(fs.move).mockResolvedValue(undefined);
      vi.mocked(fs.readJson).mockResolvedValue({
        originalPath,
        backupPath
      });

      const result = await deletionService.recover(backupPath);

      expect(result.success).toBe(true);
      expect(result.path).toBe(originalPath);
    });

    it('should fail if backup does not exist', async () => {
      const backupPath = '/backup/nonexistent.txt';

      vi.mocked(fs.pathExists).mockResolvedValue(false);

      await expect(deletionService.recover(backupPath)).rejects.toThrow();
    });
  });
});