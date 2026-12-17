import { ipcMain, dialog, app } from 'electron';
import crypto from 'crypto';
import { ServiceFactory } from '../../../core/factories/ServiceFactory';
import { IPC_CHANNELS } from '../../../shared/constants/ipcChannels';
import path from 'path';
import fs from 'fs-extra';

function getErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

export class PersistenceHandlers {
  private serviceFactory: ServiceFactory;
  private userDataPath: string;
  private backupsPath: string;

  constructor() {
    this.serviceFactory = ServiceFactory.getInstance();
    this.userDataPath = app.getPath('userData');
    this.backupsPath = path.join(this.userDataPath, 'backups');
    
    // Ensure backups directory exists
    fs.ensureDirSync(this.backupsPath);
    
    this.registerHandlers();
  }

  private resolveBackupPath(backupId: string): string {
    if (typeof backupId !== 'string' || !/^[a-zA-Z0-9_-]+$/.test(backupId)) {
      throw new Error('Invalid backup ID');
    }

    const baseDir = path.resolve(this.backupsPath);
    const backupPath = path.resolve(this.backupsPath, `${backupId}.json`);
    if (!backupPath.startsWith(baseDir + path.sep)) {
      throw new Error('Invalid backup path');
    }

    return backupPath;
  }

  private registerHandlers() {
    // Save backup
    ipcMain.handle(IPC_CHANNELS.PERSISTENCE.SAVE_BACKUP, async (_event, backup: {
      name: string;
      data: any;
      description?: string;
    }) => {
      try {
        if (!backup || typeof backup !== 'object') {
          throw new Error('Invalid backup payload');
        }

        const backupId = crypto.randomUUID();
        const backupPath = this.resolveBackupPath(backupId);
        
        const backupData = {
          id: backupId,
          name: backup.name,
          description: backup.description,
          timestamp: new Date().toISOString(),
          data: backup.data
        };

        await fs.writeJson(backupPath, backupData, { spaces: 2 });

        return {
          success: true,
          data: {
            id: backupId,
            path: backupPath
          }
        };
      } catch (error) {
        return {
          success: false,
          error: getErrorMessage(error)
        };
      }
    });

    // Load backup
    ipcMain.handle(IPC_CHANNELS.PERSISTENCE.LOAD_BACKUP, async (_event, backupId: string) => {
      try {
        const backupPath = this.resolveBackupPath(backupId);
        
        if (!await fs.pathExists(backupPath)) {
          throw new Error('Backup not found');
        }

        const backupData = await fs.readJson(backupPath);
        
        return {
          success: true,
          data: backupData
        };
      } catch (error) {
        return {
          success: false,
          error: getErrorMessage(error)
        };
      }
    });

    // List backups
    ipcMain.handle(IPC_CHANNELS.PERSISTENCE.LIST_BACKUPS, async () => {
      try {
        const files = await fs.readdir(this.backupsPath);
        const backups = [];

        for (const file of files) {
          if (file.endsWith('.json')) {
            const backupPath = path.join(this.backupsPath, file);
            try {
              const data = await fs.readJson(backupPath);
              const stats = await fs.stat(backupPath);
              
              backups.push({
                id: path.basename(file, '.json'),
                name: data?.name,
                description: data?.description,
                timestamp: data?.timestamp,
                size: stats.size
              });
            } catch (fileError) {
              console.warn(`Skipping corrupt backup file ${file}:`, getErrorMessage(fileError));
            }
          }
        }

        return {
          success: true,
          data: backups.sort((a, b) => 
            new Date(b.timestamp || 0).getTime() - new Date(a.timestamp || 0).getTime()
          )
        };
      } catch (error) {
        return {
          success: false,
          error: getErrorMessage(error)
        };
      }
    });

    // Delete backup
    ipcMain.handle(IPC_CHANNELS.PERSISTENCE.DELETE_BACKUP, async (_event, backupId: string) => {
      try {
        const backupPath = this.resolveBackupPath(backupId);
        await fs.remove(backupPath);
        
        return {
          success: true
        };
      } catch (error) {
        return {
          success: false,
          error: getErrorMessage(error)
        };
      }
    });

    // Sync to local file system
    ipcMain.handle(IPC_CHANNELS.PERSISTENCE.SYNC_TO_LOCAL, async (_event, data: any) => {
      try {
        const syncPath = path.join(this.userDataPath, 'sync');
        await fs.ensureDir(syncPath);
        
        const syncFile = path.join(syncPath, 'app-state.json');
        await fs.writeJson(syncFile, {
          ...data,
          lastSync: new Date().toISOString()
        }, { spaces: 2 });

        return {
          success: true,
          data: syncFile
        };
      } catch (error) {
        return {
          success: false,
          error: getErrorMessage(error)
        };
      }
    });

    // Load from local sync
    ipcMain.handle(IPC_CHANNELS.PERSISTENCE.LOAD_FROM_SYNC, async () => {
      try {
        const syncFile = path.join(this.userDataPath, 'sync', 'app-state.json');
        
        if (!await fs.pathExists(syncFile)) {
          return {
            success: false,
            error: 'No sync data found'
          };
        }

        const data = await fs.readJson(syncFile);
        
        return {
          success: true,
          data
        };
      } catch (error) {
        return {
          success: false,
          error: getErrorMessage(error)
        };
      }
    });

    // Export data
    ipcMain.handle(IPC_CHANNELS.PERSISTENCE.EXPORT_DATA, async (_event, data: any) => {
      try {
        const result = (await dialog.showSaveDialog({
          defaultPath: `nodevac-export-${Date.now()}.json`,
          filters: [
            { name: 'JSON Files', extensions: ['json'] }
          ]
        })) as unknown as { canceled: boolean; filePath?: string };

        if (!result.canceled && result.filePath) {
          await fs.writeJson(result.filePath, data, { spaces: 2 });
          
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
        return {
          success: false,
          error: getErrorMessage(error)
        };
      }
    });

    // Import data
    ipcMain.handle(IPC_CHANNELS.PERSISTENCE.IMPORT_DATA, async () => {
      try {
        const result = (await dialog.showOpenDialog({
          filters: [
            { name: 'JSON Files', extensions: ['json'] },
            { name: 'Backup Files', extensions: ['backup'] }
          ],
          properties: ['openFile']
        })) as unknown as { canceled: boolean; filePaths: string[] };

        if (!result.canceled && result.filePaths.length > 0) {
          const data = await fs.readJson(result.filePaths[0]);
          
          return {
            success: true,
            data
          };
        }

        return {
          success: false,
          error: 'Import cancelled'
        };
      } catch (error) {
        return {
          success: false,
          error: getErrorMessage(error)
        };
      }
    });

    // Clear all data
    ipcMain.handle(IPC_CHANNELS.PERSISTENCE.CLEAR_ALL, async () => {
      try {
        const persistence = this.serviceFactory.getPersistence();
        await persistence.clearCache();
        
        // Clear backups
        const files = await fs.readdir(this.backupsPath);
        for (const file of files) {
          await fs.remove(path.join(this.backupsPath, file));
        }

        // Clear local sync file if present
        const syncFile = path.join(this.userDataPath, 'sync', 'app-state.json');
        if (await fs.pathExists(syncFile)) {
          await fs.remove(syncFile);
        }

        return {
          success: true
        };
      } catch (error) {
        return {
          success: false,
          error: getErrorMessage(error)
        };
      }
    });

    // Get storage info
    ipcMain.handle(IPC_CHANNELS.PERSISTENCE.GET_STORAGE_INFO, async () => {
      try {
        const backupFiles = await fs.readdir(this.backupsPath);
        let totalSize = 0;

        for (const file of backupFiles) {
          const stats = await fs.stat(path.join(this.backupsPath, file));
          totalSize += stats.size;
        }

        return {
          success: true,
          data: {
            backupCount: backupFiles.length,
            totalSize,
            path: this.backupsPath
          }
        };
      } catch (error) {
        return {
          success: false,
          error: getErrorMessage(error)
        };
      }
    });
  }
}