import fastGlob from 'fast-glob';
import { Stats } from 'fs';
import { promises as fs } from 'fs';
import path from 'path';
import { IScannerService, ScanOptions, ScanResult, ScanReport, FilterOptions, ScanCallback, ProgressCallback, ScanProgress, ScanStats } from '../../interfaces/IScannerService';

export class ScannerService implements IScannerService {
  private basePath: string;
  private options: ScanOptions;
  private startTime: number = 0;
  private processedCount: number = 0;
  private errors: string[] = [];

  constructor(basePath: string = process.cwd(), options: ScanOptions = {}) {
    this.basePath = path.resolve(basePath);
    this.options = {
      deep: Infinity,
      followSymbolicLinks: false,
      absolute: true,
      dot: false,
      stats: true,
      unique: true,
      suppressErrors: false,
      concurrency: 100,
      ...options
    };
  }

  async scan(
    patterns: string[] = ['**/*'],
    onProgress?: ProgressCallback
  ): Promise<ScanResult[]> {
    this.startTime = Date.now();
    this.processedCount = 0;
    this.errors = [];

    const globOptions = {
      cwd: this.basePath,
      deep: this.options.deep,
      followSymbolicLinks: this.options.followSymbolicLinks,
      absolute: this.options.absolute,
      onlyFiles: this.options.onlyFiles,
      onlyDirectories: this.options.onlyDirectories,
      dot: this.options.dot,
      stats: this.options.stats,
      unique: this.options.unique,
      markDirectories: this.options.markDirectories,
      objectMode: this.options.objectMode,
      throwErrorOnBrokenSymbolicLink: this.options.throwErrorOnBrokenSymbolicLink,
      suppressErrors: this.options.suppressErrors,
      ignore: this.options.ignore || [],
      concurrency: this.options.concurrency
    };

    try {
      const entries = await fastGlob(patterns, globOptions);
      const results: ScanResult[] = [];
      const total = entries.length;

      for (let i = 0; i < entries.length; i++) {
        const entry = entries[i];
        const result = await this.processEntry(entry);
        
        if (result) {
          results.push(result);
          this.processedCount++;

          if (onProgress) {
            const progress = this.calculateProgress(i + 1, total);
            onProgress(progress);
          }
        }
      }

      return results;
    } catch (error) {
      this.errors.push(`Scan error: ${error}`);
      if (!this.options.suppressErrors) {
        throw error;
      }
      return [];
    }
  }

  async scanStream(
    patterns: string[] = ['**/*'],
    callback: ScanCallback,
    onProgress?: ProgressCallback
  ): Promise<ScanReport> {
    this.startTime = Date.now();
    this.processedCount = 0;
    this.errors = [];

    const stream = fastGlob.stream(patterns, {
      cwd: this.basePath,
      ...this.options
    });

    let totalFiles = 0;
    let totalDirectories = 0;
    let totalSize = 0;
    const concurrency = Math.max(1, this.options.concurrency || 100);

    return new Promise((resolve, reject) => {
      const inFlight = new Set<Promise<void>>();
      let settled = false;
      let ended = false;
      let paused = false;

      const buildReport = (): ScanReport => ({
        totalFiles,
        totalDirectories,
        totalSize,
        scanDuration: Date.now() - this.startTime,
        errors: this.errors,
        patterns,
        basePath: this.basePath,
        timestamp: new Date()
      });

      const finishIfDone = () => {
        if (ended && inFlight.size === 0 && !settled) {
          settled = true;
          resolve(buildReport());
        }
      };

      stream.on('data', (entry: string | any) => {
        if (settled) {
          return;
        }

        const task = (async () => {
          try {
            const result = await this.processEntry(entry);
            if (result && !settled) {
              await callback(result);

              if (result.isFile) {
                totalFiles++;
                totalSize += result.size || 0;
              } else if (result.isDirectory) {
                totalDirectories++;
              }

              this.processedCount++;

              if (onProgress && this.processedCount % 100 === 0) {
                const progress = this.calculateProgress(this.processedCount, -1);
                onProgress(progress);
              }
            }
          } catch (error) {
            this.errors.push(`Processing error: ${error}`);
            if (!this.options.suppressErrors && !settled) {
              settled = true;
              stream.destroy();
              reject(error);
            }
          } finally {
            inFlight.delete(task);
            if (!settled && paused && inFlight.size < concurrency) {
              paused = false;
              stream.resume();
            }
            finishIfDone();
          }
        })();

        inFlight.add(task);
        if (inFlight.size >= concurrency && !paused) {
          paused = true;
          stream.pause();
        }
      });

      stream.on('end', () => {
        ended = true;
        finishIfDone();
      });

      stream.on('error', (error) => {
        this.errors.push(`Stream error: ${error}`);
        if (!this.options.suppressErrors) {
          if (!settled) {
            settled = true;
            stream.destroy();
            reject(error);
          }
        } else {
          ended = true;
          finishIfDone();
        }
      });
    });
  }

  async filter(
    results: ScanResult[],
    options: FilterOptions
  ): Promise<ScanResult[]> {
    const normalizedExtensions = options.extensions && options.extensions.length > 0
      ? options.extensions.map(ext => {
          const lower = ext.toLowerCase();
          return lower.startsWith('.') ? lower : `.${lower}`;
        })
      : null;

    return results.filter(result => {
      if (options.minSize !== undefined && (result.size || 0) < options.minSize) {
        return false;
      }

      if (options.maxSize !== undefined && (result.size || 0) > options.maxSize) {
        return false;
      }

      if (normalizedExtensions) {
        if (!result.extension) {
          return false;
        }
        const lowerExt = result.extension.toLowerCase();
        const normalizedExt = lowerExt.startsWith('.') ? lowerExt : `.${lowerExt}`;
        if (!normalizedExtensions.includes(normalizedExt)) {
          return false;
        }
      }

      if (options.modifiedAfter) {
        if (!result.modified || result.modified < options.modifiedAfter) {
          return false;
        }
      }

      if (options.modifiedBefore) {
        if (!result.modified || result.modified > options.modifiedBefore) {
          return false;
        }
      }

      if (options.createdAfter) {
        if (!result.created || result.created < options.createdAfter) {
          return false;
        }
      }

      if (options.createdBefore) {
        if (!result.created || result.created > options.createdBefore) {
          return false;
        }
      }

      if (options.namePattern) {
        options.namePattern.lastIndex = 0;
        if (!options.namePattern.test(result.name)) {
          return false;
        }
      }

      if (options.excludeHidden && result.name.startsWith('.')) {
        return false;
      }

      if (options.excludeEmpty && result.isFile && result.size === 0) {
        return false;
      }

      return true;
    });
  }

  async findDuplicates(results: ScanResult[]): Promise<Map<string, ScanResult[]>> {
    const duplicates = new Map<string, ScanResult[]>();
    const sizeMap = new Map<number, ScanResult[]>();

    for (const result of results) {
      if (result.isFile && result.size !== undefined) {
        const existing = sizeMap.get(result.size) || [];
        existing.push(result);
        sizeMap.set(result.size, existing);
      }
    }

    for (const [size, files] of sizeMap) {
      if (files.length > 1) {
        const key = `size_${size}`;
        duplicates.set(key, files);
      }
    }

    return duplicates;
  }

  async getStats(results: ScanResult[]): Promise<ScanStats> {
    let totalSize = 0;
    let totalFiles = 0;
    let totalDirectories = 0;
    let largestFile: ScanResult | undefined = undefined;
    let smallestFile: ScanResult | undefined = undefined;
    const filesByExtension = new Map<string, number>();
    const depthDistribution = new Map<number, number>();

    for (const result of results) {
      if (result.isFile) {
        totalFiles++;
        const size = result.size ?? 0;
        totalSize += size;

        if (!largestFile || size > (largestFile.size ?? 0)) {
          largestFile = result;
        }

        if (!smallestFile || size < (smallestFile.size ?? Infinity)) {
          smallestFile = result;
        }

        if (result.extension) {
          filesByExtension.set(
            result.extension,
            (filesByExtension.get(result.extension) || 0) + 1
          );
        }
      } else if (result.isDirectory) {
        totalDirectories++;
      }

      depthDistribution.set(
        result.depth,
        (depthDistribution.get(result.depth) || 0) + 1
      );
    }

    const averageSize = totalFiles > 0 ? totalSize / totalFiles : 0;

    return {
      totalSize,
      averageSize,
      totalFiles,
      totalDirectories,
      largestFile,
      smallestFile,
      filesByExtension,
      depthDistribution
    };
  }

  watch(patterns: string[], callback: (result: ScanResult) => void): Promise<void> {
    // Implementation for watch functionality
    return Promise.resolve();
  }

  stop(): void {
    // Implementation to stop any ongoing operations
  }

  private async processEntry(entry: string | any): Promise<ScanResult | null> {
    try {
      const filePath = typeof entry === 'string' ? entry : entry.path;
      const absolutePath = path.isAbsolute(filePath) 
        ? filePath 
        : path.join(this.basePath, filePath);

      let stats: Stats | undefined;

      if (typeof entry !== 'string' && entry.stats) {
        stats = entry.stats;
      } else if (this.options.stats || typeof entry === 'string') {
        stats = await fs.lstat(absolutePath);
      }

      const name = path.basename(absolutePath);
      const extension = path.extname(name).toLowerCase();
      const relativePath = path.relative(this.basePath, absolutePath);
      const depth = relativePath.split(path.sep).length - 1;

      return {
        path: absolutePath,
        name,
        size: stats?.size,
        modified: stats?.mtime,
        created: stats?.birthtime,
        isFile: stats?.isFile() || false,
        isDirectory: stats?.isDirectory() || false,
        isSymbolicLink: stats?.isSymbolicLink() || false,
        extension: extension || undefined,
        depth,
        stats
      };
    } catch (error) {
      this.errors.push(`Failed to process ${entry}: ${error}`);
      if (!this.options.suppressErrors) {
        throw error;
      }
      return null;
    }
  }

  private calculateProgress(current: number, total: number): ScanProgress {
    const elapsed = Math.max(0, Date.now() - this.startTime);
    const percentage = total > 0 ? Math.min(100, Math.max(0, (current / total) * 100)) : 0;
    const rate = elapsed > 0 ? current / (elapsed / 1000) : 0;
    const estimated = total > 0 && rate > 0 ? Math.max(0, ((total - current) / rate) * 1000) : 0;

    return {
      total,
      processed: current,
      current: `Processing ${current}${total > 0 ? ` of ${total}` : ''}`,
      percentage,
      elapsed,
      estimated
    };
  }
}