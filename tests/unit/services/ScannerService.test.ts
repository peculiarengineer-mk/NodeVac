import { describe, it, expect, beforeEach, vi } from 'vitest';
import { ScannerService } from '@/core/services/scanner/ScannerService';
import type { ScanOptions, ScanResult } from '@/core/interfaces/IScannerService';

describe('ScannerService', () => {
  let scannerService: ScannerService;

  beforeEach(() => {
    scannerService = new ScannerService('/test/path');
  });

  describe('scan', () => {
    it('should scan directory with provided options', async () => {
      const options: ScanOptions = {
        path: '/test/path',
        pattern: '*.js',
        recursive: true,
        includeHidden: false
      };

      const progressCallback = vi.fn();
      const signal = new AbortController().signal;

      const results = await scannerService.scan(options, progressCallback, signal);

      expect(results).toBeDefined();
      expect(Array.isArray(results)).toBe(true);
    });

    it('should call progress callback during scan', async () => {
      const options: ScanOptions = {
        path: '/test/path',
        pattern: '*',
        recursive: false
      };

      const progressCallback = vi.fn();
      const signal = new AbortController().signal;

      await scannerService.scan(options, progressCallback, signal);

      expect(progressCallback).toHaveBeenCalled();
    });

    it('should respect abort signal', async () => {
      const options: ScanOptions = {
        path: '/test/path',
        pattern: '*',
        recursive: true
      };

      const abortController = new AbortController();
      const progressCallback = vi.fn();

      setTimeout(() => abortController.abort(), 10);

      await expect(
        scannerService.scan(options, progressCallback, abortController.signal)
      ).rejects.toThrow();
    });
  });

  describe('filter', () => {
    const mockResults: ScanResult[] = [
      { path: '/test/file1.js', size: 1000, type: 'file', modified: new Date() },
      { path: '/test/file2.txt', size: 2000, type: 'file', modified: new Date() },
      { path: '/test/dir', size: 0, type: 'directory', modified: new Date() }
    ];

    it('should filter by file type', async () => {
      const filtered = await scannerService.filter(mockResults, {
        types: ['file']
      });

      expect(filtered).toHaveLength(2);
      expect(filtered.every(r => r.type === 'file')).toBe(true);
    });

    it('should filter by size range', async () => {
      const filtered = await scannerService.filter(mockResults, {
        minSize: 1500,
        maxSize: 2500
      });

      expect(filtered).toHaveLength(1);
      expect(filtered[0].path).toBe('/test/file2.txt');
    });

    it('should filter by extension', async () => {
      const filtered = await scannerService.filter(mockResults, {
        extensions: ['.js']
      });

      expect(filtered).toHaveLength(1);
      expect(filtered[0].path).toBe('/test/file1.js');
    });
  });

  describe('findDuplicates', () => {
    it('should identify duplicate files by size', async () => {
      const results: ScanResult[] = [
        { path: '/test/file1.js', size: 1000, type: 'file', modified: new Date() },
        { path: '/test/file2.js', size: 1000, type: 'file', modified: new Date() },
        { path: '/test/file3.js', size: 2000, type: 'file', modified: new Date() }
      ];

      const duplicates = await scannerService.findDuplicates(results);

      expect(duplicates).toHaveLength(1);
      expect(duplicates[0].files).toHaveLength(2);
      expect(duplicates[0].size).toBe(1000);
    });

    it('should not include directories in duplicate detection', async () => {
      const results: ScanResult[] = [
        { path: '/test/dir1', size: 0, type: 'directory', modified: new Date() },
        { path: '/test/dir2', size: 0, type: 'directory', modified: new Date() }
      ];

      const duplicates = await scannerService.findDuplicates(results);

      expect(duplicates).toHaveLength(0);
    });
  });

  describe('getStats', () => {
    it('should calculate correct statistics', () => {
      const results: ScanResult[] = [
        { path: '/test/file1.js', size: 1000, type: 'file', modified: new Date() },
        { path: '/test/file2.txt', size: 2000, type: 'file', modified: new Date() },
        { path: '/test/dir', size: 4096, type: 'directory', modified: new Date() }
      ];

      const stats = scannerService.getStats(results);

      expect(stats.totalFiles).toBe(2);
      expect(stats.totalDirectories).toBe(1);
      expect(stats.totalSize).toBe(7096);
      expect(stats.averageSize).toBe(1500); // Average of files only
    });
  });
});