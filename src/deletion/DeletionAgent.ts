import trash from 'trash';
import { createReadStream, promises as fs } from 'fs';
import crypto from 'crypto';
import path from 'path';
import { v4 as uuidv4 } from 'uuid';
import fastGlob from 'fast-glob';
import {
  DeletionOptions,
  DeletionTarget,
  DeletionResult,
  DeletionBatch,
  DeletionHistory,
  SafetyCheck,
  RecoveryInfo,
  DeletionPolicy,
  DeletionStats,
  DeletionCallback,
  ProgressCallback,
  ConfirmationCallback
} from './types';

export class DeletionAgent {
  private policy: DeletionPolicy;
  private history: DeletionHistory;
  private currentBatch: DeletionBatch | null = null;
  private historyFile: string;
  private historyLoaded: Promise<void>;
  private historyCleared = false;

  constructor(policy?: Partial<DeletionPolicy>) {
    this.policy = {
      allowSystemPaths: false,
      allowHiddenFiles: true,
      allowEmptyDirectories: true,
      requireConfirmation: true,
      maxSizeWithoutConfirmation: 10 * 1024 * 1024, // 10MB
      protectedPaths: [
        '/',
        '/System',
        '/Library',
        '/Applications',
        '/Users',
        '/usr',
        '/bin',
        '/sbin',
        '/etc',
        '/var',
        '/tmp',
        process.env.HOME || '',
        'C:\\Windows',
        'C:\\Program Files',
        'C:\\Program Files (x86)',
        'C:\\Users'
      ].filter(Boolean),
      protectedExtensions: ['.system', '.dll', '.sys', '.exe'],
      excludePatterns: ['**/node_modules/**', '**/.git/**'],
      ...policy
    };

    this.historyFile = path.join(
      process.env.HOME || process.cwd(),
      '.deletion-history.json'
    );

    this.history = {
      batches: [],
      totalDeleted: 0,
      totalRecovered: 0,
      totalSize: 0,
      lastOperation: new Date()
    };

    this.historyLoaded = this.loadHistory();
  }

  async delete(
    paths: string[],
    options: DeletionOptions = {},
    onProgress?: ProgressCallback
  ): Promise<DeletionBatch> {
    const batchId = uuidv4();
    const targets = await this.identifyTargets(paths, options);
    
    if (targets.length === 0) {
      throw new Error('No valid targets found for deletion');
    }

    const batch: DeletionBatch = {
      id: batchId,
      targets,
      options,
      startTime: new Date(),
      results: [],
      totalSize: targets.reduce((sum, t) => sum + t.size, 0),
      successCount: 0,
      failureCount: 0
    };

    this.currentBatch = batch;

    // Perform safety checks and filter out unsafe targets
    const safeTargets: DeletionTarget[] = [];
    for (const target of targets) {
      const safety = await this.performSafetyCheck(target.path);
      if (!safety.safe && !options.force) {
        batch.results.push({
          success: false,
          path: target.path,
          error: `Safety check failed: ${safety.warnings.join(', ')}`,
          timestamp: new Date(),
          recoverable: false
        });
        batch.failureCount++;
        continue;
      }
      safeTargets.push(target);
    }

    if (!options.dryRun) {
      await this.historyLoaded;
    }

    // Execute deletions only on safe targets
    let processed = 0;
    for (const target of safeTargets) {
      if (onProgress) {
        onProgress(processed, safeTargets.length, target.path);
      }

      const result = await this.deleteTarget(target, options);
      batch.results.push(result);

      if (result.success) {
        batch.successCount++;
        if (!options.dryRun) {
          this.history.totalDeleted++;
          this.history.totalSize += target.size;
        }
      } else {
        batch.failureCount++;
      }

      processed++;
    }

    batch.endTime = new Date();
    if (!options.dryRun) {
      this.history.batches.push(batch);
      this.history.lastOperation = new Date();
      await this.saveHistory();
    }

    this.currentBatch = null;
    return batch;
  }

  async deleteWithPattern(
    pattern: string,
    basePath: string = process.cwd(),
    options: DeletionOptions = {}
  ): Promise<DeletionBatch> {
    const files = await fastGlob(pattern, {
      cwd: basePath,
      absolute: true,
      followSymbolicLinks: options.followSymlinks ?? false,
      onlyFiles: false,
      deep: options.maxDepth || Infinity,
      ignore: this.policy.excludePatterns
    });

    return this.delete(files, options);
  }

  async safeDelete(
    paths: string[],
    confirmCallback?: ConfirmationCallback
  ): Promise<DeletionBatch> {
    const targets = await this.identifyTargets(paths, {});
    const toDelete: string[] = [];

    for (const target of targets) {
      const safety = await this.performSafetyCheck(target.path);
      
      if (safety.requiresConfirmation || target.size > this.policy.maxSizeWithoutConfirmation) {
        const confirmed = confirmCallback ? 
          await confirmCallback(target) : 
          await this.defaultConfirmation(target, safety);
        
        if (confirmed) {
          toDelete.push(target.path);
        }
      } else if (safety.safe) {
        toDelete.push(target.path);
      }
    }

    return this.delete(toDelete, { force: false });
  }

  async recover(originalPath: string): Promise<boolean> {
    // Note: The trash module doesn't provide built-in recovery
    // This is a placeholder for OS-specific recovery implementation
    try {
      const info = await this.getRecoveryInfo(originalPath);
      if (!info.recoverable) {
        return false;
      }

      // OS-specific recovery would go here
      // For now, we just update the history
      await this.historyLoaded;
      this.history.totalRecovered++;
      await this.saveHistory();
      
      return true;
    } catch (error) {
      return false;
    }
  }

  async emptyTrash(): Promise<void> {
    // OS-specific implementation needed
    // On macOS: osascript -e 'tell application "Finder" to empty trash'
    // On Windows: Clear-RecycleBin
    // On Linux: rm -rf ~/.local/share/Trash/*
    
    if (process.platform === 'darwin') {
      const { exec } = await import('child_process');
      await new Promise((resolve, reject) => {
        exec('osascript -e \'tell application "Finder" to empty trash\'', (error) => {
          if (error) reject(error);
          else resolve(undefined);
        });
      });
    }
  }

  async getStats(): Promise<DeletionStats> {
    await this.historyLoaded;
    const filesDeleted = this.history.batches.reduce(
      (sum, batch) => sum + batch.targets.filter(t => t.type === 'file').length,
      0
    );
    
    const directoriesDeleted = this.history.batches.reduce(
      (sum, batch) => sum + batch.targets.filter(t => t.type === 'directory').length,
      0
    );

    const totalDuration = this.history.batches.reduce(
      (sum, batch) => {
        if (batch.endTime) {
          return sum + (batch.endTime.getTime() - batch.startTime.getTime());
        }
        return sum;
      },
      0
    );

    const errors = this.history.batches.reduce(
      (sum, batch) => sum + batch.failureCount,
      0
    );

    const skipped = this.history.batches.reduce(
      (sum, batch) => sum + batch.results.filter(r => !r.success && r.error?.includes('Safety')).length,
      0
    );

    return {
      filesDeleted,
      directoriesDeleted,
      totalSize: this.history.totalSize,
      duration: totalDuration,
      errors,
      skipped
    };
  }

  async cleanupOldFiles(
    directory: string,
    daysOld: number,
    options: DeletionOptions = {}
  ): Promise<DeletionBatch> {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - daysOld);

    const files = await fastGlob('**/*', {
      cwd: directory,
      absolute: true,
      stats: true,
      onlyFiles: true,
      ignore: this.policy.excludePatterns
    });

    const oldFiles = files.filter(file => {
      const stats = file.stats;
      return stats && stats.mtime < cutoffDate;
    });

    const paths = oldFiles.map(f => f.path);
    const deleteOptions = { ...options, recursive: true };
    if (paths.length === 0) {
      return this.createEmptyBatch(deleteOptions);
    }

    return this.delete(paths, deleteOptions);
  }

  async cleanupBySize(
    directory: string,
    maxTotalSize: number,
    options: DeletionOptions = {}
  ): Promise<DeletionBatch> {
    const files = await fastGlob('**/*', {
      cwd: directory,
      absolute: true,
      stats: true,
      onlyFiles: true,
      ignore: this.policy.excludePatterns
    });

    // Sort by modification time (oldest first)
    files.sort((a, b) => {
      const aTime = a.stats?.mtime?.getTime() || 0;
      const bTime = b.stats?.mtime?.getTime() || 0;
      return aTime - bTime;
    });

    let totalSize = files.reduce((sum, f) => sum + (f.stats?.size || 0), 0);
    const toDelete: string[] = [];

    for (const file of files) {
      if (totalSize <= maxTotalSize) break;
      
      toDelete.push(file.path);
      totalSize -= (file.stats?.size || 0);
    }

    if (toDelete.length === 0) {
      return this.createEmptyBatch(options);
    }

    return this.delete(toDelete, options);
  }

  async cleanupDuplicates(
    directory: string,
    keepStrategy: 'newest' | 'oldest' | 'largest' | 'smallest' = 'newest'
  ): Promise<DeletionBatch> {
    const files = await fastGlob('**/*', {
      cwd: directory,
      absolute: true,
      stats: true,
      onlyFiles: true,
      ignore: this.policy.excludePatterns
    });

    // First group by byte size
    const sizeGroups = new Map<number, typeof files>();
    
    for (const file of files) {
      const size = file.stats?.size || 0;
      const group = sizeGroups.get(size) || [];
      group.push(file);
      sizeGroups.set(size, group);
    }

    const toDelete: string[] = [];

    for (const [, group] of sizeGroups) {
      if (group.length <= 1) continue;

      // Verify duplicates with SHA-256 content hashes
      const hashGroups = new Map<string, typeof files>();
      for (const file of group) {
        try {
          const hash = await this.computeFileHash(file.path);
          const hashGroup = hashGroups.get(hash) || [];
          hashGroup.push(file);
          hashGroups.set(hash, hashGroup);
        } catch {
          // Skip unreadable files
        }
      }

      for (const [, hashGroup] of hashGroups) {
        if (hashGroup.length <= 1) continue;

        // Sort based on strategy
        switch (keepStrategy) {
          case 'newest':
            hashGroup.sort((a, b) => (b.stats?.mtime?.getTime() || 0) - (a.stats?.mtime?.getTime() || 0));
            break;
          case 'oldest':
            hashGroup.sort((a, b) => (a.stats?.mtime?.getTime() || 0) - (b.stats?.mtime?.getTime() || 0));
            break;
          case 'largest':
            hashGroup.sort((a, b) => (b.stats?.size || 0) - (a.stats?.size || 0));
            break;
          case 'smallest':
            hashGroup.sort((a, b) => (a.stats?.size || 0) - (b.stats?.size || 0));
            break;
        }

        // Keep the first one, delete the rest
        toDelete.push(...hashGroup.slice(1).map(f => f.path));
      }
    }

    if (toDelete.length === 0) {
      return this.createEmptyBatch({ force: false });
    }

    return this.delete(toDelete, { force: false });
  }

  private async identifyTargets(
    paths: string[],
    options: DeletionOptions
  ): Promise<DeletionTarget[]> {
    const targets: DeletionTarget[] = [];

    for (const inputPath of paths) {
      const absolutePath = path.resolve(inputPath);
      
      try {
        const stats = await fs.lstat(absolutePath);
        const isSymlink = stats.isSymbolicLink();
        const isDirectory = !isSymlink && stats.isDirectory();
        
        const target: DeletionTarget = {
          path: absolutePath,
          type: isSymlink ? 'symlink' : isDirectory ? 'directory' : 'file',
          size: stats.size,
          modified: stats.mtime,
          created: stats.birthtime,
          name: path.basename(absolutePath),
          parent: path.dirname(absolutePath)
        };

        // If recursive and a real directory (never recurse into symlinks),
        // push children BEFORE parent directory (bottom-up order)
        if (options.recursive && isDirectory) {
          const contents = await this.getDirectoryContents(absolutePath);
          targets.push(...contents);
        }

        targets.push(target);
      } catch (error) {
        if (!options.silent) {
          console.error(`Failed to identify target: ${inputPath}`, error);
        }
      }
    }

    return targets;
  }

  private async getDirectoryContents(dirPath: string): Promise<DeletionTarget[]> {
    const targets: DeletionTarget[] = [];
    
    const files = await fastGlob('**/*', {
      cwd: dirPath,
      absolute: true,
      stats: true,
      onlyFiles: false,
      dot: true,
      followSymbolicLinks: false
    });

    for (const file of files) {
      if (file.stats) {
        const isSymlink = file.stats.isSymbolicLink();
        targets.push({
          path: file.path,
          type: isSymlink ? 'symlink' : file.stats.isDirectory() ? 'directory' : 'file',
          size: file.stats.size,
          modified: file.stats.mtime,
          created: file.stats.birthtime,
          name: path.basename(file.path),
          parent: path.dirname(file.path)
        });
      }
    }

    // Sort bottom-up (deepest paths first, files/symlinks before directories at same depth)
    targets.sort((a, b) => {
      const depthDiff = b.path.split(path.sep).length - a.path.split(path.sep).length;
      if (depthDiff !== 0) return depthDiff;
      if (a.type === 'directory' && b.type !== 'directory') return 1;
      if (a.type !== 'directory' && b.type === 'directory') return -1;
      return 0;
    });

    return targets;
  }

  private async deleteTarget(
    target: DeletionTarget,
    options: DeletionOptions
  ): Promise<DeletionResult> {
    try {
      if (options.dryRun) {
        return {
          success: true,
          path: target.path,
          timestamp: new Date(),
          size: target.size,
          recoverable: true
        };
      }

      await trash(target.path);

      return {
        success: true,
        path: target.path,
        timestamp: new Date(),
        size: target.size,
        recoverable: true
      };
    } catch (error) {
      return {
        success: false,
        path: target.path,
        error: error instanceof Error ? error.message : String(error),
        timestamp: new Date(),
        recoverable: false
      };
    }
  }

  private async performSafetyCheck(targetPath: string): Promise<SafetyCheck> {
    const warnings: string[] = [];
    let safe = true;
    let requiresConfirmation = false;

    // Check if it's a system path
    const isSystemPath = this.isProtectedPath(targetPath);

    if (isSystemPath) {
      warnings.push('System path detected');
      safe = false;
      requiresConfirmation = true;
    }

    // Check for protected extensions
    const ext = path.extname(targetPath).toLowerCase();
    const isProtected = this.policy.protectedExtensions.includes(ext);

    if (isProtected) {
      warnings.push('Protected file type');
      safe = false;
      requiresConfirmation = true;
    }

    // Check for important files
    const importantPatterns = [
      'package.json',
      'package-lock.json',
      '.env',
      '.git',
      'node_modules',
      'Dockerfile',
      'docker-compose.yml',
      '.gitignore',
      'README.md'
    ];

    const basename = path.basename(targetPath);
    const containsImportantFiles = importantPatterns.some(
      pattern => basename === pattern || targetPath.includes(pattern)
    );

    if (containsImportantFiles) {
      warnings.push('Contains important project files');
      requiresConfirmation = true;
    }

    return {
      path: targetPath,
      safe,
      warnings,
      requiresConfirmation,
      isSystemPath,
      isProtected,
      containsImportantFiles
    };
  }

  private async defaultConfirmation(
    target: DeletionTarget,
    safety: SafetyCheck
  ): Promise<boolean> {
    // In a real implementation, this would prompt the user
    // For now, we'll be conservative and return false for unsafe operations
    return safety.safe && !safety.requiresConfirmation;
  }

  private async getRecoveryInfo(originalPath: string): Promise<RecoveryInfo> {
    // This would need OS-specific implementation
    // to check if file is in trash and recoverable
    return {
      originalPath,
      deletedAt: new Date(),
      size: 0,
      recoverable: false
    };
  }

  private async loadHistory(): Promise<void> {
    try {
      const data = await fs.readFile(this.historyFile, 'utf-8');
      const parsed = JSON.parse(data);
      
      // Convert date strings back to Date objects
      if (this.historyCleared) {
        return;
      }

      this.history = {
        ...parsed,
        lastOperation: new Date(parsed.lastOperation),
        batches: parsed.batches.map((batch: any) => ({
          ...batch,
          startTime: new Date(batch.startTime),
          endTime: batch.endTime ? new Date(batch.endTime) : undefined,
          results: batch.results.map((result: any) => ({
            ...result,
            timestamp: new Date(result.timestamp)
          }))
        }))
      };
    } catch (error) {
      // History file doesn't exist or is invalid, use defaults
    }
  }

  private async saveHistory(): Promise<void> {
    try {
      await fs.writeFile(
        this.historyFile,
        JSON.stringify(this.history, null, 2)
      );
    } catch (error) {
      console.error('Failed to save deletion history:', error);
    }
  }

  getHistory(): DeletionHistory {
    return this.history;
  }

  clearHistory(): void {
    this.historyCleared = true;
    this.history = {
      batches: [],
      totalDeleted: 0,
      totalRecovered: 0,
      totalSize: 0,
      lastOperation: new Date()
    };
    void this.historyLoaded.then(() => this.saveHistory());
  }

  private isProtectedPath(targetPath: string): boolean {
    const caseInsensitive = process.platform === 'darwin' || process.platform === 'win32';
    const normalize = (p: string): string => {
      const resolved = path.resolve(p);
      return caseInsensitive ? resolved.toLowerCase() : resolved;
    };

    const resolvedTarget = normalize(targetPath);

    return this.policy.protectedPaths.some(protectedPath => {
      if (!protectedPath) return false;
      const resolvedProtected = normalize(protectedPath);
      const isRoot = resolvedProtected === path.parse(resolvedProtected).root;
      if (isRoot) {
        return resolvedTarget === resolvedProtected;
      }

      const prefix = resolvedProtected.endsWith(path.sep)
        ? resolvedProtected
        : resolvedProtected + path.sep;
      return resolvedTarget === resolvedProtected || resolvedTarget.startsWith(prefix);
    });
  }

  private createEmptyBatch(options: DeletionOptions): DeletionBatch {
    const now = new Date();
    return {
      id: uuidv4(),
      targets: [],
      options,
      startTime: now,
      endTime: now,
      results: [],
      totalSize: 0,
      successCount: 0,
      failureCount: 0
    };
  }

  private async computeFileHash(filePath: string): Promise<string> {
    return new Promise((resolve, reject) => {
      const hash = crypto.createHash('sha256');
      const stream = createReadStream(filePath);
      stream.on('data', chunk => hash.update(chunk));
      stream.on('end', () => resolve(hash.digest('hex')));
      stream.on('error', reject);
    });
  }
}