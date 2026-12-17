import { IScannerService } from '../interfaces/IScannerService';
import { IDeletionService } from '../interfaces/IDeletionService';
import { IPersistenceService } from '../interfaces/IPersistenceService';
import { ScannerService } from '../services/scanner/ScannerService';
import { DeletionService } from '../services/deletion/DeletionService';
import { PersistenceService } from '../services/persistence/PersistenceService';

export interface ServiceConfig {
  scanner?: Partial<IScannerService>;
  deletion?: Partial<IDeletionService>;
  persistence?: Partial<IPersistenceService>;
  basePath?: string;
}

function isScannerService(obj: unknown): obj is IScannerService {
  return (
    typeof obj === 'object' &&
    obj !== null &&
    typeof (obj as IScannerService).scan === 'function'
  );
}

function isDeletionService(obj: unknown): obj is IDeletionService {
  return (
    typeof obj === 'object' &&
    obj !== null &&
    typeof (obj as IDeletionService).delete === 'function'
  );
}

function isPersistenceService(obj: unknown): obj is IPersistenceService {
  return (
    typeof obj === 'object' &&
    obj !== null &&
    typeof (obj as IPersistenceService).getData === 'function'
  );
}

export class ServiceFactory {
  private static instance: ServiceFactory | undefined;
  private scannerService!: IScannerService;
  private deletionService!: IDeletionService;
  private persistenceService!: IPersistenceService;
  
  private constructor(config?: ServiceConfig) {
    this.initializeServices(config);
  }
  
  private initializeServices(config?: ServiceConfig): void {
    const basePath = config?.basePath || process.cwd();
    
    // Initialize Scanner Service
    this.scannerService = isScannerService(config?.scanner)
      ? config.scanner
      : new ScannerService(basePath);
    
    // Initialize Deletion Service
    this.deletionService = isDeletionService(config?.deletion)
      ? config.deletion
      : new DeletionService();
    
    // Initialize Persistence Service
    this.persistenceService = isPersistenceService(config?.persistence)
      ? config.persistence
      : new PersistenceService();
  }
  
  static getInstance(config?: ServiceConfig): ServiceFactory {
    if (!ServiceFactory.instance) {
      ServiceFactory.instance = new ServiceFactory(config);
    } else if (config) {
      ServiceFactory.instance.initializeServices(config);
    }
    return ServiceFactory.instance;
  }
  
  static resetInstance(): void {
    ServiceFactory.instance = undefined;
  }
  
  getScanner(): IScannerService {
    return this.scannerService;
  }
  
  getDeletion(): IDeletionService {
    return this.deletionService;
  }
  
  getPersistence(): IPersistenceService {
    return this.persistenceService;
  }
  
  // Allow dependency injection for testing
  setScanner(scanner: IScannerService): void {
    this.scannerService = scanner;
  }
  
  setDeletion(deletion: IDeletionService): void {
    this.deletionService = deletion;
  }
  
  setPersistence(persistence: IPersistenceService): void {
    this.persistenceService = persistence;
  }
}

// Export lazy singleton proxy for convenience without eager instantiation at import time
export const serviceFactory: ServiceFactory = new Proxy({} as ServiceFactory, {
  get(_target, prop) {
    const instance = ServiceFactory.getInstance();
    const value = Reflect.get(instance, prop, instance);
    return typeof value === 'function' ? value.bind(instance) : value;
  }
});