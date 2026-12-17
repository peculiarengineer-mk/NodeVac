import { IDeletionService, DeletionOptions, DeletionResult, SafeDeletionOptions, RecoveryResult, DeletionHistory, ValidationResult, DeletionSchedule, HistoryOptions } from '../../interfaces/IDeletionService';
import trash from 'trash';
import { promises as fs } from 'fs';
import path from 'path';
import { v4 as uuidv4 } from 'uuid';

export class DeletionService implements IDeletionService {
  private history: DeletionHistory[] = [];
  
  async delete(paths: string[], options: DeletionOptions = {}): Promise<DeletionResult> {
    const deleted: string[] = [];
    const failed: string[] = [];
    const errors: Error[] = [];
    let totalSize = 0;
    const startTime = Date.now();
    
    for (const filePath of paths) {
      try {
        // Get file size before deletion while the path still exists
        let fileSize = 0;
        try {
          const stats = await fs.lstat(filePath);
          fileSize = stats.size;
        } catch {}

        if (!options.dryRun) {
          if (options.moveToTrash !== false) {
            await trash(filePath);
          } else {
            await fs.rm(filePath, {
              recursive: options.recursive ?? true,
              force: options.force ?? false
            });
          }
        }
        deleted.push(filePath);
        totalSize += fileSize;
      } catch (error) {
        failed.push(filePath);
        errors.push(error as Error);
      }
    }
    
    const result: DeletionResult = {
      success: failed.length === 0,
      deleted,
      failed,
      errors: errors.length > 0 ? errors : undefined,
      totalSize,
      duration: Date.now() - startTime
    };
    
    // Add to history
    this.history.push({
      id: uuidv4(),
      timestamp: new Date(),
      paths,
      options,
      result,
      recoverable: options.moveToTrash !== false
    });
    
    return result;
  }
  
  async safeDelete(paths: string[], options: SafeDeletionOptions = {}): Promise<DeletionResult> {
    // Perform validation first
    const validation = await this.validateDeletion(paths);
    
    if (!validation.valid && !options.force) {
      return {
        success: false,
        deleted: [],
        failed: paths,
        errors: [new Error(validation.errors.join(', '))]
      };
    }
    
    // Backup if requested
    if (options.backupFirst) {
      // Implementation for backup
    }
    
    return this.delete(paths, options);
  }
  
  async recover(recoveryId: string): Promise<RecoveryResult> {
    // Recovery implementation would be OS-specific
    return {
      success: false,
      recovered: [],
      failed: [],
      errors: [new Error('Recovery not implemented')]
    };
  }
  
  async getHistory(options: HistoryOptions = {}): Promise<DeletionHistory[]> {
    let filtered = [...this.history];
    
    if (options.startDate) {
      filtered = filtered.filter(h => h.timestamp >= options.startDate!);
    }
    
    if (options.endDate) {
      filtered = filtered.filter(h => h.timestamp <= options.endDate!);
    }
    
    if (options.limit !== undefined) {
      filtered = filtered.slice(0, options.limit);
    }
    
    return filtered;
  }
  
  async validateDeletion(paths: string[]): Promise<ValidationResult> {
    const warnings: string[] = [];
    const errors: string[] = [];
    let safetyScore = 100;

    const caseInsensitive = process.platform === 'darwin' || process.platform === 'win32';
    const normalizeForCompare = (p: string): string => {
      const resolved = path.resolve(p);
      return caseInsensitive ? resolved.toLowerCase() : resolved;
    };

    const exactSystemPaths = ['/', 'C:\\', '/Users', '/home'];
    const prefixSystemPaths = [
      '/System',
      '/Library',
      '/Applications',
      '/usr',
      '/bin',
      '/sbin',
      '/etc',
      '/var',
      '/private/etc',
      '/private/var',
      'C:\\Windows',
      'C:\\Program Files',
      'C:\\Program Files (x86)',
      'C:\\ProgramData'
    ];
    
    for (const filePath of paths) {
      // Check if path exists
      try {
        await fs.access(filePath);
      } catch {
        errors.push(`Path does not exist: ${filePath}`);
        safetyScore -= 10;
      }
      
      // Check for system paths using normalized, boundary-aware matching
      const resolvedFile = normalizeForCompare(filePath);
      const isSystemPath =
        exactSystemPaths.some(sp => resolvedFile === normalizeForCompare(sp)) ||
        prefixSystemPaths.some(sp => {
          const resolvedSystem = normalizeForCompare(sp);
          const prefix = resolvedSystem.endsWith(path.sep)
            ? resolvedSystem
            : resolvedSystem + path.sep;
          const isWinPath = /^[a-zA-Z]:\\/.test(sp);
          return (
            resolvedFile === resolvedSystem ||
            resolvedFile.startsWith(prefix) ||
            (isWinPath && resolvedFile.startsWith(resolvedSystem + '\\'))
          );
        });

      if (isSystemPath) {
        errors.push(`System path detected: ${filePath}`);
        safetyScore -= 50;
      }
      
      // Check for important files
      const importantFiles = ['package.json', '.env', '.git'];
      const basename = path.basename(filePath);
      if (importantFiles.includes(basename)) {
        warnings.push(`Important file: ${filePath}`);
        safetyScore -= 20;
      }
    }
    
    return {
      valid: errors.length === 0,
      warnings,
      errors,
      safetyScore: Math.max(0, safetyScore)
    };
  }
  
  async scheduleDelete(paths: string[], schedule: DeletionSchedule): Promise<string> {
    // Scheduling implementation would require a task scheduler
    return uuidv4();
  }
  
  async cleanupOldFiles(directory: string, daysOld: number, options?: DeletionOptions): Promise<DeletionResult> {
    // Implementation for cleaning old files
    return this.delete([], options);
  }
  
  async cleanupBySize(directory: string, maxTotalSize: number, options?: DeletionOptions): Promise<DeletionResult> {
    // Implementation for size-based cleanup
    return this.delete([], options);
  }
  
  async cleanupDuplicates(directory: string, keepStrategy: 'newest' | 'oldest' | 'largest' | 'smallest'): Promise<DeletionResult> {
    // Implementation for duplicate cleanup
    return this.delete([]);
  }
}