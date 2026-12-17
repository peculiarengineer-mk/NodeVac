# NodeVac API Documentation

## Overview

The NodeVac API provides programmatic access to all scanning, deletion, and persistence features.

## Core Services

### ServiceFactory

The ServiceFactory provides access to all core services:

```typescript
import { ServiceFactory } from '@nodevac/core';

const factory = ServiceFactory.getInstance();
const scanner = factory.getScanner();
const deletion = factory.getDeletion();
const persistence = factory.getPersistence();
```

### Scanner Service

```typescript
interface IScannerService {
  scan(options: ScanOptions, progress?: ProgressCallback): Promise<ScanResult[]>;
  filter(results: ScanResult[], filters: FilterOptions): Promise<ScanResult[]>;
  findDuplicates(results: ScanResult[]): Promise<DuplicateGroup[]>;
  getStats(results: ScanResult[]): ScanStatistics;
  export(results: ScanResult[], format: ExportFormat): Promise<string>;
}
```

#### Example Usage

```typescript
const scanner = factory.getScanner();

// Perform scan
const results = await scanner.scan({
  path: '/Users/example/projects',
  pattern: '**/node_modules',
  recursive: true,
  includeHidden: false
}, (progress, current) => {
  console.log(`Scanning: ${current} (${progress}%)`);
});

// Filter results
const filtered = await scanner.filter(results, {
  minSize: 1000000, // 1MB
  maxSize: 100000000, // 100MB
  types: ['directory']
});

// Find duplicates
const duplicates = await scanner.findDuplicates(filtered);
console.log(`Found ${duplicates.length} duplicate groups`);
```

### Deletion Service

```typescript
interface IDeletionService {
  delete(path: string, options?: DeleteOptions): Promise<DeleteResult>;
  deleteMany(paths: string[], options?: DeleteOptions): Promise<DeleteResult[]>;
  recover(backupId: string): Promise<RecoverResult>;
  validatePaths(paths: string[]): Promise<ValidationResult>;
  getRecoveryInfo(): Promise<RecoveryInfo>;
}
```

#### Example Usage

```typescript
const deletion = factory.getDeletion();

// Validate before deletion
const validation = await deletion.validatePaths([
  '/path/to/file1',
  '/path/to/file2'
]);

if (validation.valid.length > 0) {
  // Delete with backup
  const results = await deletion.deleteMany(validation.valid, {
    moveToTrash: true,
    createBackup: true,
    backupLocation: '/backups'
  });
  
  // Check results
  results.forEach(result => {
    if (result.success) {
      console.log(`Deleted: ${result.path}`);
    } else {
      console.error(`Failed: ${result.error}`);
    }
  });
}
```

### Persistence Service

```typescript
interface IPersistenceService {
  saveState(name: string, data: any): Promise<string>;
  loadState(id: string): Promise<any>;
  listStates(): Promise<SavedState[]>;
  deleteState(id: string): Promise<void>;
  sync(provider: SyncProvider): Promise<SyncResult>;
  backup(options?: BackupOptions): Promise<BackupResult>;
  restore(backupId: string): Promise<void>;
}
```

#### Example Usage

```typescript
const persistence = factory.getPersistence();

// Save application state
const stateId = await persistence.saveState('before-cleanup', {
  scanResults: results,
  settings: currentSettings,
  timestamp: Date.now()
});

// Create backup
const backup = await persistence.backup({
  compress: true,
  encrypt: false
});

console.log(`Backup created: ${backup.id}`);

// Sync to cloud
const syncResult = await persistence.sync('cloud');
if (syncResult.success) {
  console.log('Data synchronized successfully');
}
```

## IPC Communication

For Electron applications, use the IPC handlers:

### Main Process

```typescript
import { HandlerManager } from '@nodevac/main';

// Initialize handlers
const handlers = HandlerManager.getInstance();

// Handlers are automatically registered
```

### Renderer Process

```typescript
// Scanner operations
const results = await window.electronAPI.scanner.scan(options);
const filtered = await window.electronAPI.scanner.filter(results, filters);

// Deletion operations
const deleteResult = await window.electronAPI.deletion.deleteFiles({
  paths: selectedFiles,
  moveToTrash: true
});

// Persistence operations
const backup = await window.electronAPI.persistence.saveBackup({
  name: 'My Backup',
  data: appState
});
```

## Events

Subscribe to real-time events:

```typescript
// Progress events
window.electronAPI.scanner.onProgress((data) => {
  console.log(`Progress: ${data.progress}%`);
});

// Deletion events
window.electronAPI.deletion.onProgress((data) => {
  console.log(`Deleting: ${data.current}`);
});
```

## Error Handling

All service methods return typed results:

```typescript
interface ServiceResult<T> {
  success: boolean;
  data?: T;
  error?: string;
}

// Example
const result = await window.electronAPI.scanner.scan(options);
if (result.success) {
  console.log('Scan complete:', result.data);
} else {
  console.error('Scan failed:', result.error);
}
```

## Type Definitions

Full TypeScript definitions are available:

```typescript
import type {
  ScanOptions,
  ScanResult,
  FilterOptions,
  DeleteOptions,
  DeleteResult,
  SavedState,
  SyncProvider,
  BackupOptions
} from '@nodevac/types';
```