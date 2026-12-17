import { SafetyManager } from '../../deletion/SafetyManager';
import { formatBytes } from '../utils/format';
import {
  DeletionItem,
  DeletionSummary,
  DeletionPreferences,
  ProjectContext,
  RecoveryOption,
  BackupStatus,
  RiskLevel
} from '../components/types/deletion';

export interface AnalysisInput {
  selectedPaths: string[];
  preferences: DeletionPreferences;
  backupStatus: BackupStatus;
}

export class DeletionAnalysisService {
  private static readonly ONE_GB = 1024 * 1024 * 1024;
  private static readonly SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;
  
  static async analyzeDeletion(input: AnalysisInput): Promise<DeletionSummary> {
    const { selectedPaths, preferences, backupStatus } = input;
    
    // Convert paths to DeletionItems
    const items = await this.pathsToDeletionItems(selectedPaths);
    
    // Calculate totals
    const totalSize = items.reduce((sum, item) => sum + item.size, 0);
    const totalFiles = items.filter(item => item.type === 'file').length;
    const totalDirectories = items.filter(item => item.type === 'directory').length;
    
    // Categorize items by risk level
    const highRiskItems = items.filter(item => item.isHighRisk);
    const systemFiles = items.filter(item => item.isSystemFile);
    const protectedItems = items.filter(item => item.isProtected);
    const largeItems = items.filter(item => item.size > this.ONE_GB);
    
    // Find recently modified items
    const cutoffDate = new Date(Date.now() - (preferences.recentFileThreshold * 24 * 60 * 60 * 1000));
    const recentlyModified = items.filter(item => item.modified > cutoffDate);
    
    // Analyze project contexts
    const projectContexts = await this.analyzeProjectContexts(items);
    
    // Estimate deletion time
    const estimatedTime = this.estimateDeletionTime(totalSize, items.length);
    
    // Determine if trash is available
    const canUseTrash = await this.canUseTrash(items);
    
    // Get recovery options
    const recoveryOptions = await this.getRecoveryOptions(items, canUseTrash);
    
    return {
      items,
      totalSize,
      totalFiles,
      totalDirectories,
      highRiskItems,
      systemFiles,
      protectedItems,
      largeItems,
      recentlyModified,
      projectContexts,
      estimatedTime,
      canUseTrash,
      recoveryOptions,
      backupStatus
    };
  }
  
  private static async pathsToDeletionItems(paths: string[]): Promise<DeletionItem[]> {
    const items: DeletionItem[] = [];
    const fs = require('fs').promises;
    const path = require('path');
    
    for (const itemPath of paths) {
      try {
        const stats = await fs.stat(itemPath);
        const parent = path.dirname(itemPath);
        const name = path.basename(itemPath);
        
        // Detect if it's a node_modules directory
        const isNodeModules = name === 'node_modules' || itemPath.includes('/node_modules/');
        
        // Get project info if it's in a node_modules
        let projectName: string | undefined;
        let packageVersion: string | undefined;
        
        if (isNodeModules) {
          const projectInfo = await this.getProjectInfo(itemPath);
          projectName = projectInfo.name;
          packageVersion = projectInfo.version;
        }
        
        // Calculate size (for directories, we'd need to traverse them)
        const size = await this.calculateItemSize(itemPath, stats);
        
        // Get item count for directories
        const itemCount = stats.isDirectory() ? await this.getDirectoryItemCount(itemPath) : undefined;
        
        // Assess risk level
        const riskAssessment = await this.assessItemRisk(itemPath, stats);
        
        const item: DeletionItem = {
          path: itemPath,
          name,
          type: stats.isDirectory() ? 'directory' : stats.isSymbolicLink() ? 'symlink' : 'file',
          size,
          modified: stats.mtime,
          created: stats.birthtime || stats.ctime,
          parent,
          isNodeModules,
          projectName,
          packageVersion,
          isHighRisk: riskAssessment.isHighRisk,
          riskReasons: riskAssessment.reasons,
          isSystemFile: riskAssessment.isSystemFile,
          isProtected: riskAssessment.isProtected,
          itemCount
        };
        
        items.push(item);
      } catch (error) {
        console.warn(`Failed to analyze path ${itemPath}:`, error);
        // Create a minimal item for paths that can't be accessed
        items.push({
          path: itemPath,
          name: path.basename(itemPath),
          type: 'file',
          size: 0,
          modified: new Date(),
          created: new Date(),
          parent: path.dirname(itemPath),
          isNodeModules: false,
          isHighRisk: true,
          riskReasons: ['Cannot access file information'],
          isSystemFile: false,
          isProtected: true
        });
      }
    }
    
    return items;
  }
  
  private static async calculateItemSize(itemPath: string, stats: any): Promise<number> {
    if (stats.isFile()) {
      return stats.size;
    }
    
    if (stats.isDirectory()) {
      // For performance, we'll use a fast directory size calculation
      // In a real implementation, you might want to cache this or do it asynchronously
      return await this.calculateDirectorySize(itemPath);
    }
    
    return 0;
  }
  
  private static async calculateDirectorySize(dirPath: string): Promise<number> {
    const fs = require('fs').promises;
    const path = require('path');
    let totalSize = 0;
    
    try {
      const entries = await fs.readdir(dirPath, { withFileTypes: true });
      
      for (const entry of entries) {
        const fullPath = path.join(dirPath, entry.name);
        
        if (entry.isFile()) {
          try {
            const stats = await fs.stat(fullPath);
            totalSize += stats.size;
          } catch {
            // Skip files that can't be accessed
          }
        } else if (entry.isDirectory()) {
          // Recursively calculate subdirectory size
          totalSize += await this.calculateDirectorySize(fullPath);
        }
      }
    } catch {
      // Return 0 if directory can't be read
    }
    
    return totalSize;
  }
  
  private static async getDirectoryItemCount(dirPath: string): Promise<number> {
    const fs = require('fs').promises;
    
    try {
      const entries = await fs.readdir(dirPath);
      return entries.length;
    } catch {
      return 0;
    }
  }
  
  private static async assessItemRisk(itemPath: string, stats: any): Promise<{
    isHighRisk: boolean;
    reasons: string[];
    isSystemFile: boolean;
    isProtected: boolean;
  }> {
    const path = require('path');
    const reasons: string[] = [];
    let isHighRisk = false;
    let isSystemFile = false;
    let isProtected = false;
    
    // Check if it's outside node_modules (higher risk)
    if (!itemPath.includes('/node_modules/') && path.basename(itemPath) !== 'node_modules') {
      isHighRisk = true;
      reasons.push('Not in node_modules directory');
    }
    
    // Check for system paths
    const systemPaths = ['/System', '/Library', '/usr', '/bin', '/sbin', '/etc'];
    if (systemPaths.some(sysPath => itemPath.startsWith(sysPath))) {
      isSystemFile = true;
      isProtected = true;
      isHighRisk = true;
      reasons.push('System directory');
    }
    
    // Check for protected files
    const protectedFiles = ['.git', 'package.json', 'package-lock.json', '.env'];
    const fileName = path.basename(itemPath);
    if (protectedFiles.includes(fileName)) {
      isProtected = true;
      isHighRisk = true;
      reasons.push('Protected project file');
    }
    
    // Check file extensions that might be risky
    const riskyExtensions = ['.exe', '.app', '.dmg', '.pkg'];
    const ext = path.extname(itemPath).toLowerCase();
    if (riskyExtensions.includes(ext)) {
      isSystemFile = true;
      isHighRisk = true;
      reasons.push('Executable file');
    }
    
    // Large files are higher risk
    if (stats.size > this.ONE_GB) {
      isHighRisk = true;
      reasons.push(`Large file (${formatBytes(stats.size)})`);
    }
    
    // Recently modified files are higher risk
    const sevenDaysAgo = Date.now() - this.SEVEN_DAYS_MS;
    if (stats.mtime.getTime() > sevenDaysAgo) {
      isHighRisk = true;
      reasons.push('Recently modified');
    }
    
    return { isHighRisk, reasons, isSystemFile, isProtected };
  }
  
  private static async getProjectInfo(itemPath: string): Promise<{ name?: string; version?: string }> {
    const fs = require('fs').promises;
    const path = require('path');
    
    // Look for package.json in parent directories
    let currentPath = path.dirname(itemPath);
    const root = path.parse(currentPath).root;
    
    while (currentPath !== root) {
      try {
        const packagePath = path.join(currentPath, 'package.json');
        const packageContent = await fs.readFile(packagePath, 'utf-8');
        const packageJson = JSON.parse(packageContent);
        
        return {
          name: packageJson.name,
          version: packageJson.version
        };
      } catch {
        // Continue looking in parent directory
      }
      
      currentPath = path.dirname(currentPath);
    }
    
    return {};
  }
  
  private static async analyzeProjectContexts(items: DeletionItem[]): Promise<ProjectContext[]> {
    const projectMap = new Map<string, ProjectContext>();
    const fs = require('fs').promises;
    const path = require('path');
    
    for (const item of items) {
      // Find the nearest package.json
      let currentPath = item.parent;
      const root = path.parse(currentPath).root;
      let projectPath: string | null = null;
      
      while (currentPath !== root) {
        try {
          const packagePath = path.join(currentPath, 'package.json');
          await fs.access(packagePath);
          projectPath = currentPath;
          break;
        } catch {
          // Continue looking up
        }
        currentPath = path.dirname(currentPath);
      }
      
      if (projectPath) {
        if (!projectMap.has(projectPath)) {
          try {
            const packagePath = path.join(projectPath, 'package.json');
            const packageContent = await fs.readFile(packagePath, 'utf-8');
            const packageJson = JSON.parse(packageContent);
            
            // Check for lock files
            const lockFiles = ['package-lock.json', 'yarn.lock', 'pnpm-lock.yaml'];
            let hasLockFile = false;
            let packageManager: 'npm' | 'yarn' | 'pnpm' | 'unknown' = 'unknown';
            
            for (const lockFile of lockFiles) {
              try {
                await fs.access(path.join(projectPath, lockFile));
                hasLockFile = true;
                if (lockFile === 'package-lock.json') packageManager = 'npm';
                else if (lockFile === 'yarn.lock') packageManager = 'yarn';
                else if (lockFile === 'pnpm-lock.yaml') packageManager = 'pnpm';
                break;
              } catch {
                // Lock file doesn't exist
              }
            }
            
            // Get last modified time
            const stats = await fs.stat(packagePath);
            
            projectMap.set(projectPath, {
              name: packageJson.name || path.basename(projectPath),
              path: projectPath,
              type: packageManager,
              packageFile: packagePath,
              affectedItems: [],
              totalSize: 0,
              hasLockFile,
              lastModified: stats.mtime
            });
          } catch {
            // Couldn't read package.json
          }
        }
        
        const project = projectMap.get(projectPath);
        if (project) {
          project.affectedItems.push(item);
          project.totalSize += item.size;
        }
      }
    }
    
    return Array.from(projectMap.values());
  }
  
  private static estimateDeletionTime(totalSize: number, itemCount: number): number {
    // Base time estimates:
    // - 100 MB/second for modern SSDs
    // - 50 files/second processing overhead
    // - Additional overhead for large directories
    
    const sizeTimeSeconds = totalSize / (100 * 1024 * 1024); // 100 MB/s
    const fileTimeSeconds = itemCount / 50; // 50 files/s
    const overheadSeconds = Math.sqrt(itemCount) / 10; // Processing overhead
    
    return Math.max(1, Math.ceil(sizeTimeSeconds + fileTimeSeconds + overheadSeconds));
  }
  
  private static async canUseTrash(items: DeletionItem[]): Promise<boolean> {
    // Check if all items can be moved to trash
    // On macOS, most items can go to trash unless they're system files
    // On Windows/Linux, similar rules apply
    
    const systemItems = items.filter(item => item.isSystemFile || item.isProtected);
    
    // If more than half are system files, recommend permanent deletion
    if (systemItems.length > items.length / 2) {
      return false;
    }
    
    // Check if trash is available on the system
    return process.platform === 'darwin' || process.platform === 'win32' || process.platform === 'linux';
  }
  
  private static async getRecoveryOptions(items: DeletionItem[], canUseTrash: boolean): Promise<RecoveryOption[]> {
    const options: RecoveryOption[] = [];
    
    if (canUseTrash) {
      options.push({
        type: 'trash',
        available: true,
        timeWindow: 30,
        description: 'Items moved to trash can be restored for 30 days',
        instructions: [
          'Open Trash/Recycle Bin',
          'Select items to restore',
          'Click "Restore" or drag back to original location'
        ]
      });
    }
    
    // Check if backup is available
    options.push({
      type: 'backup',
      available: false, // This would be determined by backup service
      timeWindow: 7,
      description: 'Create backup before deletion for 7-day recovery',
      instructions: [
        'Backup will be stored in ~/NodeVac/Backups',
        'Use NodeVac recovery tool to restore from backup',
        'Backups are automatically cleaned after 7 days'
      ]
    });
    
    if (!canUseTrash) {
      options.push({
        type: 'none',
        available: true,
        description: 'Permanent deletion - no recovery options available',
        instructions: [
          'Items will be permanently deleted',
          'No recovery options available',
          'Consider creating manual backup before proceeding'
        ]
      });
    }
    
    return options;
  }
  
  static generatePreflightReport(summary: DeletionSummary): string {
    let report = '📊 Deletion Preflight Report\n';
    report += '═'.repeat(50) + '\n\n';
    
    // Summary
    report += `📈 SUMMARY:\n`;
    report += `  Total Items: ${summary.items.length} (${summary.totalFiles} files, ${summary.totalDirectories} folders)\n`;
    report += `  Total Size: ${formatBytes(summary.totalSize)}\n`;
    report += `  Estimated Time: ${this.formatTime(summary.estimatedTime)}\n`;
    report += `  Projects Affected: ${summary.projectContexts.length}\n\n`;
    
    // Risk Assessment
    if (summary.highRiskItems.length > 0) {
      report += `⚠️  HIGH RISK ITEMS (${summary.highRiskItems.length}):\n`;
      summary.highRiskItems.slice(0, 5).forEach(item => {
        report += `  • ${item.name} (${formatBytes(item.size)}) - ${item.riskReasons.join(', ')}\n`;
      });
      if (summary.highRiskItems.length > 5) {
        report += `  ... and ${summary.highRiskItems.length - 5} more\n`;
      }
      report += '\n';
    }
    
    // System Files
    if (summary.systemFiles.length > 0) {
      report += `🛡️  SYSTEM FILES (${summary.systemFiles.length}):\n`;
      summary.systemFiles.slice(0, 3).forEach(item => {
        report += `  • ${item.name}\n`;
      });
      if (summary.systemFiles.length > 3) {
        report += `  ... and ${summary.systemFiles.length - 3} more\n`;
      }
      report += '\n';
    }
    
    // Project Contexts
    if (summary.projectContexts.length > 0) {
      report += `📦 AFFECTED PROJECTS:\n`;
      summary.projectContexts.forEach(project => {
        report += `  • ${project.name} (${project.type}) - ${formatBytes(project.totalSize)}\n`;
      });
      report += '\n';
    }
    
    // Recovery Options
    report += `💾 RECOVERY OPTIONS:\n`;
    summary.recoveryOptions.forEach(option => {
      const status = option.available ? '✅' : '❌';
      report += `  ${status} ${option.description}\n`;
    });
    
    return report;
  }
  
  private static formatTime(seconds: number): string {
    if (seconds < 60) return `${seconds}s`;
    if (seconds < 3600) return `${Math.ceil(seconds / 60)}m`;
    return `${Math.ceil(seconds / 3600)}h`;
  }
}