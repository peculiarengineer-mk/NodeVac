import { ipcMain, dialog, BrowserWindow } from 'electron';
import * as fs from 'fs/promises';
import { ServiceFactory } from '../../../core/factories/ServiceFactory';
import { IPC_CHANNELS } from '../../../shared/constants/ipcChannels';
import type { ScanOptions, ScanProgress, ScanResult } from '../../../core/interfaces/IScannerService';
import { validateScanOptions, ValidationError } from '../../utils/validation';

function formatCsvValue(value: unknown): string {
  if (value === null || value === undefined) {
    return '';
  }
  const str = typeof value === 'object' ? JSON.stringify(value) : String(value);
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function serializeExportData(data: unknown, format: 'json' | 'csv' | 'html'): string {
  if (format === 'json') {
    return JSON.stringify(data, null, 2);
  }

  if (format === 'csv') {
    if (!Array.isArray(data)) {
      return `value\n${formatCsvValue(data)}\n`;
    }
    if (data.length === 0) {
      return '';
    }
    const firstItem = data[0];
    if (firstItem && typeof firstItem === 'object' && !Array.isArray(firstItem)) {
      const headers = Array.from(
        new Set(
          data.flatMap((row) =>
            row && typeof row === 'object' ? Object.keys(row as Record<string, unknown>) : []
          )
        )
      );
      const lines = [headers.map(formatCsvValue).join(',')];
      for (const row of data) {
        const record = (row && typeof row === 'object' ? row : {}) as Record<string, unknown>;
        lines.push(headers.map((header) => formatCsvValue(record[header])).join(','));
      }
      return `${lines.join('\n')}\n`;
    }
    return `value\n${data.map(formatCsvValue).join('\n')}\n`;
  }

  const escapedJson = JSON.stringify(data, null, 2)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
  return `<!DOCTYPE html><html><head><meta charset="utf-8"><title>NodeVac Export</title></head><body><pre>${escapedJson}</pre></body></html>`;
}

export class ScannerHandlers {
  private serviceFactory: ServiceFactory;
  private scanAbortController: AbortController | null = null;

  constructor() {
    this.serviceFactory = ServiceFactory.getInstance();
    this.registerHandlers();
  }

  private registerHandlers() {
    // Handle scan initiation
    ipcMain.handle(IPC_CHANNELS.SCANNER.SCAN, async (event, options: ScanOptions) => {
      let controller: AbortController | null = null;
      try {
        // Validate input parameters
        const validatedOptions = validateScanOptions(options);
        
        if (this.scanAbortController) {
          this.scanAbortController.abort();
        }
        controller = new AbortController();
        this.scanAbortController = controller;

        const scanner = this.serviceFactory.getScanner();
        controller.signal.addEventListener('abort', () => {
          scanner.stop();
        }, { once: true });
        
        // Send progress updates to renderer
        const progressCallback = (progress: ScanProgress) => {
          if (controller?.signal.aborted) {
            return;
          }
          const window = BrowserWindow.fromWebContents(event.sender);
          if (window && !window.isDestroyed()) {
            window.webContents.send(IPC_CHANNELS.SCANNER.PROGRESS, {
              progress: progress.percentage,
              current: progress.current,
              processed: progress.processed,
              total: progress.total,
              timestamp: Date.now()
            });
          }
        };

        const patterns: string[] = validatedOptions.include?.length
          ? validatedOptions.include
          : ['**/*'];
        const results = await scanner.scan(patterns, progressCallback);
        
        return {
          success: true,
          data: results
        };
      } catch (error) {
        console.error('Scanner scan error:', error);
        return {
          success: false,
          error: error instanceof ValidationError ? error.message : 'An error occurred during scanning'
        };
      } finally {
        if (controller && this.scanAbortController === controller) {
          this.scanAbortController = null;
        }
      }
    });

    // Handle scan cancellation
    ipcMain.handle(IPC_CHANNELS.SCANNER.CANCEL, async () => {
      if (this.scanAbortController) {
        this.scanAbortController.abort();
        return { success: true };
      }
      return { success: false, error: 'No active scan to cancel' };
    });

    // Handle filter application
    ipcMain.handle(IPC_CHANNELS.SCANNER.FILTER, async (_event, results: ScanResult[], filters: any) => {
      try {
        // Validate input parameters
        if (!Array.isArray(results)) {
          throw new ValidationError('Results must be an array');
        }
        
        if (results.length > 10000) {
          throw new ValidationError('Results array too large (max 10000 items)');
        }
        
        const scanner = this.serviceFactory.getScanner();
        const filtered = await scanner.filter(results, filters);
        
        return {
          success: true,
          data: filtered
        };
      } catch (error) {
        console.error('Scanner filter error:', error);
        return {
          success: false,
          error: error instanceof ValidationError ? error.message : 'An error occurred during filtering'
        };
      }
    });

    // Handle duplicate detection
    ipcMain.handle(IPC_CHANNELS.SCANNER.FIND_DUPLICATES, async (_event, results: ScanResult[]) => {
      try {
        const scanner = this.serviceFactory.getScanner();
        const duplicates = await scanner.findDuplicates(results);
        
        return {
          success: true,
          data: duplicates
        };
      } catch (error) {
        return {
          success: false,
          error: error instanceof Error ? error.message : String(error)
        };
      }
    });

    // Handle directory selection dialog
    ipcMain.handle(IPC_CHANNELS.SCANNER.SELECT_DIRECTORY, async () => {
      try {
        const result = (await dialog.showOpenDialog({
          properties: ['openDirectory']
        })) as unknown as { canceled: boolean; filePaths: string[] };
        
        if (!result.canceled && result.filePaths.length > 0) {
          return {
            success: true,
            data: result.filePaths[0]
          };
        }
        
        return {
          success: false,
          error: 'No directory selected'
        };
      } catch (error) {
        console.error('Directory selection error:', error);
        return {
          success: false,
          error: error instanceof Error ? error.message : String(error)
        };
      }
    });

    // Handle export functionality
    ipcMain.handle(IPC_CHANNELS.SCANNER.EXPORT, async (_event, data: any, format: 'json' | 'csv' | 'html') => {
      try {
        // Validate format parameter
        const validFormats = ['json', 'csv', 'html'];
        if (!validFormats.includes(format)) {
          throw new ValidationError(`Invalid export format. Must be one of: ${validFormats.join(', ')}`);
        }

        if (data === undefined) {
          throw new ValidationError('Export data cannot be undefined');
        }
        
        // Validate data size (prevent memory exhaustion)
        const dataStr = JSON.stringify(data);
        if (dataStr === undefined) {
          throw new ValidationError('Export data cannot be serialized');
        }
        if (dataStr.length > 50 * 1024 * 1024) { // 50MB limit
          throw new ValidationError('Export data too large (max 50MB)');
        }
        
        const result = (await dialog.showSaveDialog({
          filters: [
            { name: format.toUpperCase(), extensions: [format] }
          ]
        })) as unknown as { canceled: boolean; filePath?: string };

        if (!result.canceled && result.filePath) {
          const content = serializeExportData(data, format);
          await fs.writeFile(result.filePath, content, 'utf-8');
          
          return {
            success: true,
            data: result.filePath
          };
        }
        
        return {
          success: false,
          error: 'Export cancelled'
        };
      } catch (error) {
        console.error('Scanner export error:', error);
        return {
          success: false,
          error: error instanceof ValidationError ? error.message : 'An error occurred during export'
        };
      }
    });

    // Handle statistics generation
    ipcMain.handle(IPC_CHANNELS.SCANNER.GET_STATS, async (_event, results: ScanResult[]) => {
      try {
        const scanner = this.serviceFactory.getScanner();
        const stats = await scanner.getStats(results);
        
        return {
          success: true,
          data: stats
        };
      } catch (error) {
        return {
          success: false,
          error: error instanceof Error ? error.message : String(error)
        };
      }
    });
  }

  public cleanup() {
    if (this.scanAbortController) {
      this.scanAbortController.abort();
    }
  }
}