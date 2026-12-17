import { promises as fs } from 'fs';
import path from 'path';
import os from 'os';
import { execFile } from 'child_process';
import { promisify } from 'util';
import { RecoveryInfo, DeletionResult } from './types';

const execFileAsync = promisify(execFile);

export class RecoveryManager {
  private recoveryIndex: Map<string, RecoveryInfo>;
  private indexFile: string;
  private indexLoaded: Promise<void>;

  constructor() {
    this.recoveryIndex = new Map();
    this.indexFile = path.join(
      os.homedir(),
      '.deletion-recovery-index.json'
    );
    this.indexLoaded = this.loadIndex();
  }

  async trackDeletion(originalPath: string, result: DeletionResult): Promise<void> {
    if (!result.success) return;
    await this.indexLoaded;

    const info: RecoveryInfo = {
      originalPath,
      deletedAt: result.timestamp,
      size: result.size || 0,
      recoverable: result.recoverable,
      expiresAt: this.calculateExpiration()
    };

    // Try to find trash location based on OS
    const trashPath = await this.findInTrash(originalPath);
    if (trashPath) {
      info.trashPath = trashPath;
    }

    this.recoveryIndex.set(originalPath, info);
    await this.saveIndex();
  }

  async recover(originalPath: string): Promise<boolean> {
    await this.indexLoaded;
    const info = this.recoveryIndex.get(originalPath);
    if (!info || !info.recoverable) {
      return false;
    }

    try {
      const recovered = await this.performRecovery(info);
      if (recovered) {
        this.recoveryIndex.delete(originalPath);
        await this.saveIndex();
      }
      return recovered;
    } catch (error) {
      console.error(`Recovery failed for ${originalPath}:`, error);
      return false;
    }
  }

  async recoverMultiple(paths: string[]): Promise<Map<string, boolean>> {
    const results = new Map<string, boolean>();
    
    for (const path of paths) {
      const success = await this.recover(path);
      results.set(path, success);
    }
    
    return results;
  }

  async listRecoverable(): Promise<RecoveryInfo[]> {
    await this.indexLoaded;
    const now = new Date();
    const recoverable: RecoveryInfo[] = [];

    for (const [path, info] of this.recoveryIndex) {
      if (info.recoverable && (!info.expiresAt || info.expiresAt > now)) {
        recoverable.push(info);
      }
    }

    return recoverable;
  }

  async cleanupExpired(): Promise<number> {
    await this.indexLoaded;
    const now = new Date();
    let cleaned = 0;

    for (const [path, info] of this.recoveryIndex) {
      if (info.expiresAt && info.expiresAt <= now) {
        this.recoveryIndex.delete(path);
        cleaned++;
      }
    }

    if (cleaned > 0) {
      await this.saveIndex();
    }

    return cleaned;
  }

  async getTrashSize(): Promise<number> {
    try {
      const platform = os.platform();
      
      if (platform === 'darwin') {
        // macOS
        const trashDir = path.join(os.homedir(), '.Trash');
        const { stdout } = await execFileAsync('du', ['-sk', trashDir]);
        const kb = parseInt(stdout.trim(), 10);
        return Number.isNaN(kb) ? 0 : kb * 1024;
      } else if (platform === 'linux') {
        // Linux
        const trashDir = path.join(os.homedir(), '.local', 'share', 'Trash');
        const { stdout } = await execFileAsync('du', ['-sk', trashDir]);
        const kb = parseInt(stdout.trim(), 10);
        return Number.isNaN(kb) ? 0 : kb * 1024;
      } else if (platform === 'win32') {
        // Windows - Get Recycle Bin size
        const { stdout } = await execFileAsync('powershell', [
          '-NoProfile',
          '-Command',
          '(Get-ChildItem -Path "$env:SYSTEMDRIVE\\$Recycle.Bin" -Recurse -Force -ErrorAction SilentlyContinue | Measure-Object -Property Length -Sum).Sum'
        ]);
        const bytes = parseInt(stdout.trim(), 10);
        return Number.isNaN(bytes) ? 0 : bytes;
      }
    } catch {
      return 0;
    }
    
    return 0;
  }

  async emptyTrash(): Promise<boolean> {
    await this.indexLoaded;
    try {
      const platform = os.platform();
      
      if (platform === 'darwin') {
        // macOS
        await execFileAsync('osascript', ['-e', 'tell application "Finder" to empty trash']);
        this.recoveryIndex.clear();
        await this.saveIndex();
        return true;
      } else if (platform === 'linux') {
        // Linux
        const trashDir = path.join(os.homedir(), '.local', 'share', 'Trash');
        const entries = await fs.readdir(trashDir).catch(() => [] as string[]);
        for (const entry of entries) {
          await fs.rm(path.join(trashDir, entry), { recursive: true, force: true });
        }
        this.recoveryIndex.clear();
        await this.saveIndex();
        return true;
      } else if (platform === 'win32') {
        // Windows
        await execFileAsync('powershell', [
          '-NoProfile',
          '-Command',
          'Clear-RecycleBin -Force -ErrorAction SilentlyContinue'
        ]);
        this.recoveryIndex.clear();
        await this.saveIndex();
        return true;
      }
    } catch (error) {
      console.error('Failed to empty trash:', error);
      return false;
    }
    
    return false;
  }

  private async performRecovery(info: RecoveryInfo): Promise<boolean> {
    const platform = os.platform();
    
    try {
      if (info.trashPath) {
        await fs.mkdir(path.dirname(info.originalPath), { recursive: true });
        await fs.rename(info.trashPath, info.originalPath);
        return true;
      }

      if (platform === 'darwin') {
        // macOS - Use AppleScript via execFile with argv (no shell or string interpolation)
        const script = [
          'on run argv',
          '  set targetName to item 1 of argv',
          '  set targetDir to item 2 of argv',
          '  tell application "Finder"',
          '    set restored to false',
          '    repeat with trash_item in (items of trash)',
          '      if (name of trash_item as text) is equal to targetName then',
          '        move trash_item to (POSIX file targetDir as alias)',
          '        set restored to true',
          '        exit repeat',
          '      end if',
          '    end repeat',
          '    return restored',
          '  end tell',
          'end run'
        ].join('\n');

        const targetName = path.basename(info.originalPath);
        const targetDir = path.dirname(info.originalPath);
        const { stdout } = await execFileAsync('osascript', [
          '-e',
          script,
          targetName,
          targetDir
        ]);
        return stdout.trim() === 'true';
      }
    } catch (error) {
      console.error('Recovery error:', error);
    }
    
    return false;
  }

  private async findInTrash(originalPath: string): Promise<string | null> {
    const platform = os.platform();
    const fileName = path.basename(originalPath);
    
    try {
      if (platform === 'darwin') {
        // macOS Trash
        const trashPath = path.join(os.homedir(), '.Trash', fileName);
        await fs.access(trashPath);
        return trashPath;
        
      } else if (platform === 'linux') {
        // Linux Trash
        const trashPath = path.join(os.homedir(), '.local/share/Trash/files', fileName);
        await fs.access(trashPath);
        return trashPath;
        
      } else if (platform === 'win32') {
        // Windows Recycle Bin - more complex to find
        // Would need to search $Recycle.Bin with proper permissions
        return null;
      }
    } catch {
      // File not found in trash
    }
    
    return null;
  }

  private calculateExpiration(): Date {
    const expiration = new Date();
    expiration.setDate(expiration.getDate() + 30); // 30 days retention
    return expiration;
  }

  private async loadIndex(): Promise<void> {
    try {
      const data = await fs.readFile(this.indexFile, 'utf-8');
      const parsed = JSON.parse(data);
      
      this.recoveryIndex = new Map(
        Object.entries(parsed).map(([key, value]: [string, any]) => [
          key,
          {
            ...value,
            deletedAt: new Date(value.deletedAt),
            expiresAt: value.expiresAt ? new Date(value.expiresAt) : undefined
          }
        ])
      );
    } catch {
      // Index file doesn't exist or is invalid
      this.recoveryIndex = new Map();
    }
  }

  private async saveIndex(): Promise<void> {
    try {
      const data: any = {};
      
      for (const [key, value] of this.recoveryIndex) {
        data[key] = {
          ...value,
          deletedAt: value.deletedAt.toISOString(),
          expiresAt: value.expiresAt?.toISOString()
        };
      }
      
      await fs.writeFile(this.indexFile, JSON.stringify(data, null, 2));
    } catch (error) {
      console.error('Failed to save recovery index:', error);
    }
  }

  generateRecoveryReport(): string {
    const recoverable = Array.from(this.recoveryIndex.values())
      .filter(info => info.recoverable);
    
    let report = '♻️  Recovery Status Report\n';
    report += '═'.repeat(50) + '\n\n';
    
    if (recoverable.length === 0) {
      report += '📭 No recoverable items in index\n';
    } else {
      report += `📦 Recoverable Items: ${recoverable.length}\n\n`;
      
      const recent = recoverable
        .sort((a, b) => b.deletedAt.getTime() - a.deletedAt.getTime())
        .slice(0, 10);
      
      report += 'Recent Deletions:\n';
      recent.forEach(info => {
        const age = this.getAge(info.deletedAt);
        const size = this.formatSize(info.size);
        report += `  • ${path.basename(info.originalPath)}\n`;
        report += `    📁 ${info.originalPath}\n`;
        report += `    🕒 ${age} ago | 📊 ${size}\n`;
        if (info.expiresAt) {
          const daysLeft = Math.ceil(
            (info.expiresAt.getTime() - Date.now()) / (1000 * 60 * 60 * 24)
          );
          report += `    ⏳ Expires in ${daysLeft} days\n`;
        }
        report += '\n';
      });
      
      if (recoverable.length > 10) {
        report += `... and ${recoverable.length - 10} more items\n`;
      }
    }
    
    return report;
  }

  private getAge(date: Date): string {
    const seconds = Math.floor((Date.now() - date.getTime()) / 1000);
    
    if (seconds < 60) return `${seconds} seconds`;
    const minutes = Math.floor(seconds / 60);
    if (minutes < 60) return `${minutes} minutes`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours} hours`;
    const days = Math.floor(hours / 24);
    return `${days} days`;
  }

  private formatSize(bytes: number): string {
    const units = ['B', 'KB', 'MB', 'GB'];
    let size = bytes;
    let unitIndex = 0;
    
    while (size >= 1024 && unitIndex < units.length - 1) {
      size /= 1024;
      unitIndex++;
    }
    
    return `${size.toFixed(2)} ${units[unitIndex]}`;
  }
}