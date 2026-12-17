import { ipcMain, shell, BrowserWindow } from 'electron';
import { ServiceFactory } from '../../../core/factories/ServiceFactory';
import { IPC_CHANNELS } from '../../../shared/constants/ipcChannels';
import { validateDeletionOptions, validateArray, validateFilePath, ValidationError } from '../../utils/validation';
import path from 'path';
import fs from 'fs-extra';

export class DeletionHandlers {
  private serviceFactory: ServiceFactory;
  private deletionAbortController: AbortController | null = null;

  constructor() {
    this.serviceFactory = ServiceFactory.getInstance();
    this.registerHandlers();
  }

  private registerHandlers() {
    // Handle file deletion
    ipcMain.handle(IPC_CHANNELS.DELETION.DELETE_FILES, async (event, options: {
      paths: string[];
      moveToTrash?: boolean;
      force?: boolean;
      createBackup?: boolean;
      backupLocation?: string;
    }) => {
      let controller: AbortController | null = null;
      try {
        // Validate input parameters
        const validatedOptions = validateDeletionOptions(options);
        
        // Additional validation for deletion-specific options
        if (!validatedOptions.paths || validatedOptions.paths.length === 0) {
          throw new ValidationError('No paths provided for deletion');
        }
        
        if (validatedOptions.paths.length > 1000) {
          throw new ValidationError('Too many paths for deletion (max 1000)');
        }
        
        if (this.deletionAbortController) {
          this.deletionAbortController.abort();
        }
        controller = new AbortController();
        this.deletionAbortController = controller;

        const deletion = this.serviceFactory.getDeletion();
        const results = [];

        for (const filePath of validatedOptions.paths) {
          if (controller.signal.aborted) {
            break;
          }

          try {
            // Check if file exists
            const stats = await fs.stat(filePath);
            const fileInfo = {
              path: filePath,
              type: stats.isDirectory() ? 'directory' : 'file',
              size: stats.size
            };

            // Create backup if requested
            let backupPath: string | undefined = undefined;
            if (validatedOptions.createBackup && validatedOptions.backupLocation) {
              const backupName = `${path.basename(filePath)}_${Date.now()}`;
              backupPath = path.join(validatedOptions.backupLocation, backupName);
              await fs.copy(filePath, backupPath);
            }

            // Delete or move to trash
            if (validatedOptions.moveToTrash) {
              await shell.trashItem(filePath);
              results.push({
                ...fileInfo,
                success: true,
                backupPath
              });
            } else {
              const deleteResult = await deletion.delete([filePath], {
                moveToTrash: false,
                recursive: true,
                force: validatedOptions.force
              });

              if (deleteResult.success) {
                results.push({
                  ...fileInfo,
                  success: true,
                  backupPath
                });
              } else {
                const errorMessage =
                  deleteResult.errors && deleteResult.errors.length > 0
                    ? deleteResult.errors
                        .map(err => (err instanceof Error ? err.message : String(err)))
                        .join('; ')
                    : `Failed to delete ${filePath}`;
                results.push({
                  ...fileInfo,
                  success: false,
                  error: errorMessage,
                  backupPath
                });
              }
            }

            // Send progress update
            const window = BrowserWindow.fromWebContents(event.sender);
            if (window && !window.isDestroyed()) {
              window.webContents.send(IPC_CHANNELS.DELETION.PROGRESS, {
                current: filePath,
                processed: results.length,
                total: validatedOptions.paths.length
              });
            }
          } catch (error) {
            const message = error instanceof Error ? error.message : String(error);
            results.push({
              path: filePath,
              success: false,
              error: message
            });
          }
        }

        return {
          success: true,
          data: results
        };
      } catch (error) {
        console.error('Deletion error:', error);
        return {
          success: false,
          error: error instanceof ValidationError ? error.message : 'An error occurred during deletion'
        };
      } finally {
        if (controller && this.deletionAbortController === controller) {
          this.deletionAbortController = null;
        }
      }
    });

    // Handle deletion cancellation
    ipcMain.handle(IPC_CHANNELS.DELETION.CANCEL_OPERATION, async () => {
      if (this.deletionAbortController) {
        this.deletionAbortController.abort();
        return { success: true };
      }
      return { success: false, error: 'No active deletion to cancel' };
    });

    // Handle file recovery
    ipcMain.handle(IPC_CHANNELS.DELETION.RECOVER_FILES, async (_event, paths: string[]) => {
      try {
        // Validate input paths
        const validatedPaths = validateArray(paths, 'recovery paths', 1000, (item, index) => 
          validateFilePath(item, `recovery path ${index}`)
        );
        
        const deletion = this.serviceFactory.getDeletion();
        const results = [];

        for (const backupPath of validatedPaths) {
          try {
            const recoverResult = await deletion.recover(backupPath);
            if (recoverResult.success) {
              results.push({
                ...recoverResult,
                path: backupPath,
                success: true
              });
            } else {
              const errorMessage =
                recoverResult.errors && recoverResult.errors.length > 0
                  ? recoverResult.errors
                      .map(err => (err instanceof Error ? err.message : String(err)))
                      .join('; ')
                  : `Failed to recover ${backupPath}`;
              results.push({
                ...recoverResult,
                path: backupPath,
                success: false,
                error: errorMessage
              });
            }
          } catch (error) {
            results.push({
              path: backupPath,
              success: false,
              error: error instanceof Error ? error.message : String(error)
            });
          }
        }

        return {
          success: true,
          data: results
        };
      } catch (error) {
        return {
          success: false,
          error: error instanceof Error ? error.message : String(error)
        };
      }
    });

    // Get recovery information
    ipcMain.handle(IPC_CHANNELS.DELETION.GET_RECOVERY_INFO, async () => {
      try {
        const deletion = this.serviceFactory.getDeletion();
        const history = await deletion.getHistory({ includeRecovered: false });
        const recoverable = history.filter(entry => entry.recoverable);
        
        return {
          success: true,
          data: {
            recoverableCount: recoverable.length,
            entries: recoverable
          }
        };
      } catch (error) {
        return {
          success: false,
          error: error instanceof Error ? error.message : String(error)
        };
      }
    });

    // Validate deletion paths
    ipcMain.handle(IPC_CHANNELS.DELETION.VALIDATE_PATHS, async (_event, paths: string[]) => {
      try {
        const validatedPaths = validateArray(paths, 'paths', 1000, (item, index) =>
          validateFilePath(item, `path ${index}`)
        );
        const deletion = this.serviceFactory.getDeletion();
        const validation = await deletion.validateDeletion(validatedPaths);
        
        return {
          success: true,
          data: validation
        };
      } catch (error) {
        return {
          success: false,
          error: error instanceof Error ? error.message : String(error)
        };
      }
    });

    // Empty trash
    ipcMain.handle(IPC_CHANNELS.DELETION.EMPTY_TRASH, async () => {
      return {
        success: false,
        error: 'Emptying system trash programmatically is not supported; please empty the trash manually'
      };
    });
  }

  public cleanup() {
    if (this.deletionAbortController) {
      this.deletionAbortController.abort();
    }
  }
}