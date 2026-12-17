import path from 'path';
import os from 'os';
import fsSync, { promises as fs } from 'fs';
import { DeletionTarget, SafetyCheck } from './types';

export class SafetyManager {
  private static readonly EXACT_CRITICAL_PATHS = [
    '/',
    '/Users',
    '/home',
    'C:\\'
  ];

  private static readonly CRITICAL_PATHS = [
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
    'C:\\Users\\Default',
    'C:\\ProgramData'
  ];

  private static readonly CRITICAL_DIRECTORIES = [
    '.git',
    'node_modules',
    '.vscode',
    '.idea',
    'venv',
    '.env',
    'dist',
    'build',
    'out',
    'target'
  ];

  private static readonly CRITICAL_FILES = [
    'package.json',
    'package-lock.json',
    'yarn.lock',
    'pnpm-lock.yaml',
    'Gemfile',
    'Gemfile.lock',
    'requirements.txt',
    'Pipfile',
    'Pipfile.lock',
    'composer.json',
    'composer.lock',
    'Cargo.toml',
    'Cargo.lock',
    'go.mod',
    'go.sum',
    '.env',
    '.env.local',
    '.env.production',
    'config.json',
    'settings.json',
    'database.sqlite',
    'database.db'
  ];

  private static readonly DANGEROUS_EXTENSIONS = [
    '.dll',
    '.sys',
    '.exe',
    '.so',
    '.dylib',
    '.framework',
    '.kext',
    '.app',
    '.bat',
    '.cmd',
    '.sh',
    '.ps1'
  ];

  static async assessSafety(target: DeletionTarget): Promise<SafetyCheck> {
    const warnings: string[] = [];
    let safe = true;
    let requiresConfirmation = false;

    // Check absolute critical paths
    const isSystemPath = this.isCriticalSystemPath(target.path);
    if (isSystemPath) {
      warnings.push('Critical system path - deletion blocked');
      safe = false;
    }

    // Check if it's user's home directory
    const caseInsensitive = process.platform === 'darwin' || process.platform === 'win32';
    const resolvedTarget = path.resolve(target.path);
    const resolvedHome = path.resolve(os.homedir());
    const isSamePath = (a: string, b: string): boolean =>
      caseInsensitive ? a.toLowerCase() === b.toLowerCase() : a === b;

    if (isSamePath(resolvedTarget, resolvedHome)) {
      warnings.push('User home directory - deletion blocked');
      safe = false;
    }

    // Check for critical directories
    const dirName = path.basename(target.path);
    if (this.CRITICAL_DIRECTORIES.includes(dirName)) {
      warnings.push(`Critical directory "${dirName}" - requires confirmation`);
      requiresConfirmation = true;
    }

    // Check for critical files
    const fileName = path.basename(target.path);
    if (this.CRITICAL_FILES.includes(fileName)) {
      warnings.push(`Critical file "${fileName}" - requires confirmation`);
      requiresConfirmation = true;
    }

    // Check dangerous extensions
    const ext = path.extname(target.path).toLowerCase();
    if (this.DANGEROUS_EXTENSIONS.includes(ext)) {
      warnings.push(`System file type "${ext}" - requires confirmation`);
      requiresConfirmation = true;
    }

    // Check if target is in current working directory
    const cwd = path.resolve(process.cwd());
    if (isSamePath(resolvedTarget, cwd)) {
      warnings.push('Current working directory - requires confirmation');
      requiresConfirmation = true;
    }

    // Check file size (very large files)
    if (target.size > 1024 * 1024 * 1024) { // 1GB
      warnings.push(`Large file (${this.formatSize(target.size)}) - requires confirmation`);
      requiresConfirmation = true;
    }

    // Check if directory contains many items
    if (target.type === 'directory') {
      const itemCount = await this.countDirectoryItems(target.path);
      if (itemCount > 1000) {
        warnings.push(`Directory contains ${itemCount} items - requires confirmation`);
        requiresConfirmation = true;
      }
    }

    // Check for version control
    if (await this.containsVersionControl(target.path)) {
      warnings.push('Contains version control files - requires confirmation');
      requiresConfirmation = true;
    }

    return {
      path: target.path,
      safe,
      warnings,
      requiresConfirmation,
      isSystemPath,
      isProtected: !safe || requiresConfirmation,
      containsImportantFiles: warnings.some(w => w.includes('Critical'))
    };
  }

  static async createBackupMetadata(target: DeletionTarget): Promise<any> {
    return {
      originalPath: target.path,
      deletedAt: new Date().toISOString(),
      type: target.type,
      size: target.size,
      permissions: await this.getFilePermissions(target.path),
      parent: target.parent,
      metadata: {
        created: target.created,
        modified: target.modified,
        name: target.name
      }
    };
  }

  static validatePath(inputPath: string): { valid: boolean; reason?: string } {
    // Check for null or empty
    if (!inputPath || inputPath.trim() === '') {
      return { valid: false, reason: 'Path cannot be empty' };
    }

    // Check for path traversal attempts
    if (inputPath.split(/[\\/]/).includes('..')) {
      return { valid: false, reason: 'Path traversal not allowed' };
    }

    // Check for invalid characters (allow Windows drive-letter colon like C:\ or C:/)
    const pathToCheck = process.platform === 'win32'
      ? inputPath.replace(/^[a-zA-Z]:([\\/])/, '$1')
      : inputPath;
    const invalidChars = process.platform === 'win32'
      ? /[<>:"|?*\0]/
      : /[\0]/;

    if (invalidChars.test(pathToCheck)) {
      return { valid: false, reason: 'Path contains invalid characters' };
    }

    // Check absolute path to critical system directories
    const absolutePath = path.resolve(inputPath);
    if (this.isCriticalSystemPath(absolutePath)) {
      return { valid: false, reason: 'Cannot delete critical system path' };
    }

    return { valid: true };
  }

  private static isCriticalSystemPath(targetPath: string): boolean {
    const caseInsensitive = process.platform === 'darwin' || process.platform === 'win32';
    const normalizeForCompare = (p: string): string => {
      const resolved = path.resolve(p);
      return caseInsensitive ? resolved.toLowerCase() : resolved;
    };

    let resolvedPath = path.resolve(targetPath);
    try {
      resolvedPath = fsSync.realpathSync(resolvedPath);
    } catch {
      // Path may not exist yet; fall back to path.resolve()
    }

    const targetForCompare = caseInsensitive ? resolvedPath.toLowerCase() : resolvedPath;

    if (this.EXACT_CRITICAL_PATHS.some(critical => targetForCompare === normalizeForCompare(critical))) {
      return true;
    }

    return this.CRITICAL_PATHS.some(critical => {
      const criticalForCompare = normalizeForCompare(critical);
      const prefix = criticalForCompare.endsWith(path.sep)
        ? criticalForCompare
        : criticalForCompare + path.sep;
      const isWinPath = /^[a-zA-Z]:\\/.test(critical);
      return (
        targetForCompare === criticalForCompare ||
        targetForCompare.startsWith(prefix) ||
        (isWinPath && targetForCompare.startsWith(criticalForCompare + '\\'))
      );
    });
  }

  private static async countDirectoryItems(dirPath: string): Promise<number> {
    try {
      const items = await fs.readdir(dirPath);
      return items.length;
    } catch {
      return 0;
    }
  }

  private static async containsVersionControl(targetPath: string): Promise<boolean> {
    const vcsMarkers = ['.git', '.svn', '.hg', '.bzr'];
    
    try {
      if ((await fs.stat(targetPath)).isDirectory()) {
        const items = await fs.readdir(targetPath);
        return items.some(item => vcsMarkers.includes(item));
      }
      
      // Check parent directory for VCS
      const parentDir = path.dirname(targetPath);
      const parentItems = await fs.readdir(parentDir);
      return parentItems.some(item => vcsMarkers.includes(item));
    } catch {
      return false;
    }
  }

  private static async getFilePermissions(filePath: string): Promise<string> {
    try {
      const stats = await fs.stat(filePath);
      return (stats.mode & parseInt('777', 8)).toString(8);
    } catch {
      return '000';
    }
  }

  private static formatSize(bytes: number): string {
    const units = ['B', 'KB', 'MB', 'GB', 'TB'];
    let size = bytes;
    let unitIndex = 0;
    
    while (size >= 1024 && unitIndex < units.length - 1) {
      size /= 1024;
      unitIndex++;
    }
    
    return `${size.toFixed(2)} ${units[unitIndex]}`;
  }

  static generateSafetyReport(checks: SafetyCheck[]): string {
    const blocked = checks.filter(c => !c.safe);
    const warnings = checks.filter(c => c.requiresConfirmation);
    const safe = checks.filter(c => c.safe && !c.requiresConfirmation);

    let report = '🛡️ Safety Assessment Report\n';
    report += '═'.repeat(50) + '\n\n';

    if (blocked.length > 0) {
      report += '❌ BLOCKED (Cannot be deleted):\n';
      blocked.forEach(check => {
        report += `  • ${check.path}\n`;
        check.warnings.forEach(w => report += `    ⚠️  ${w}\n`);
      });
      report += '\n';
    }

    if (warnings.length > 0) {
      report += '⚠️  REQUIRES CONFIRMATION:\n';
      warnings.forEach(check => {
        report += `  • ${check.path}\n`;
        check.warnings.forEach(w => report += `    📝 ${w}\n`);
      });
      report += '\n';
    }

    if (safe.length > 0) {
      report += '✅ SAFE TO DELETE:\n';
      safe.forEach(check => {
        report += `  • ${check.path}\n`;
      });
      report += '\n';
    }

    report += '─'.repeat(50) + '\n';
    report += `Total: ${checks.length} items\n`;
    report += `Blocked: ${blocked.length} | Warnings: ${warnings.length} | Safe: ${safe.length}\n`;

    return report;
  }
}