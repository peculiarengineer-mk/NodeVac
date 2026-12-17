import { ScannerHandlers } from './scanner/scannerHandlers';
import { DeletionHandlers } from './deletion/deletionHandlers';
import { PersistenceHandlers } from './persistence/persistenceHandlers';
import { app } from 'electron';

export class HandlerManager {
  private static instance: HandlerManager;
  private scannerHandlers: ScannerHandlers;
  private deletionHandlers: DeletionHandlers;
  private persistenceHandlers: PersistenceHandlers;

  private constructor() {
    this.scannerHandlers = new ScannerHandlers();
    this.deletionHandlers = new DeletionHandlers();
    this.persistenceHandlers = new PersistenceHandlers();
    
    // Cleanup on app quit
    app.on('before-quit', () => {
      this.cleanup();
    });
  }

  public static getInstance(): HandlerManager {
    if (!HandlerManager.instance) {
      HandlerManager.instance = new HandlerManager();
    }
    return HandlerManager.instance;
  }

  public cleanup() {
    this.scannerHandlers.cleanup();
    this.deletionHandlers.cleanup();
  }
}