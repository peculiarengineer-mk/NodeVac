import { app, BrowserWindow, ipcMain, shell } from 'electron';
import * as fs from 'fs/promises';
import { HandlerManager } from './handlers/handlerManager';
import { registerStoreHandlers } from './store/ipcHandlers';
import { ServiceFactory } from '../core/factories/ServiceFactory';
import { IPC_CHANNELS } from '../shared/constants/ipcChannels';
import * as path from 'path';

let mainWindow: BrowserWindow | null = null;
let handlersRegistered = false;

function getErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

function isSystemPath(resolvedPath: string): boolean {
  const normalizedPosix = resolvedPath.replace(/\\/g, '/');
  const lowerPosix = normalizedPosix.toLowerCase();

  if (normalizedPosix === '/' || /^[a-z]:\/?$/.test(lowerPosix)) {
    return true;
  }

  const unixSystemPrefixes = [
    '/system',
    '/library',
    '/usr',
    '/bin',
    '/sbin',
    '/etc',
    '/var',
    '/private/etc',
    '/private/var',
    '/dev',
    '/proc',
    '/sys',
    '/boot'
  ];

  for (const prefix of unixSystemPrefixes) {
    if (lowerPosix === prefix || lowerPosix.startsWith(`${prefix}/`)) {
      return true;
    }
  }

  const windowsSystemPrefixes = [
    'c:/windows',
    'c:/program files',
    'c:/program files (x86)',
    'c:/programdata',
    'c:/system volume information'
  ];

  for (const prefix of windowsSystemPrefixes) {
    if (lowerPosix === prefix || lowerPosix.startsWith(`${prefix}/`)) {
      return true;
    }
  }

  return false;
}

async function computeDirectorySize(dirPath: string): Promise<number> {
  let totalSize = 0;
  const stack: string[] = [dirPath];

  while (stack.length > 0) {
    const currentDir = stack.pop()!;
    let entries;
    try {
      entries = await fs.readdir(currentDir, { withFileTypes: true });
    } catch {
      continue;
    }

    for (const entry of entries) {
      if (entry.isSymbolicLink()) {
        continue;
      }

      const fullPath = path.join(currentDir, entry.name);
      if (entry.isDirectory()) {
        stack.push(fullPath);
      } else {
        try {
          const stats = await fs.lstat(fullPath);
          totalSize += stats.size;
        } catch {
          // Ignore unreadable or vanished entries
        }
      }
    }
  }

  return totalSize;
}

async function findNodeModulesDirs(rootPath: string, maxResults = 100): Promise<string[]> {
  const found: string[] = [];
  const queue: string[] = [rootPath];

  while (queue.length > 0 && found.length < maxResults) {
    const currentDir = queue.shift()!;
    let entries;
    try {
      entries = await fs.readdir(currentDir, { withFileTypes: true });
    } catch {
      continue;
    }

    for (const entry of entries) {
      if (found.length >= maxResults) {
        break;
      }
      if (entry.isSymbolicLink() || !entry.isDirectory()) {
        continue;
      }

      const fullPath = path.join(currentDir, entry.name);
      if (entry.name === 'node_modules') {
        found.push(fullPath);
        // Prune: do not traverse inside node_modules
      } else {
        queue.push(fullPath);
      }
    }
  }

  return found;
}

function registerIpcHandlers(): void {
  if (handlersRegistered) {
    return;
  }
  handlersRegistered = true;

  HandlerManager.getInstance();
  registerStoreHandlers();

  // Register app-level IPC handlers with error handling
  ipcMain.handle(IPC_CHANNELS.APP.MINIMIZE, async () => {
    try {
      if (mainWindow && !mainWindow.isDestroyed()) {
        mainWindow.minimize();
        return { success: true };
      }
      return { success: false, error: 'Window not available' };
    } catch (error) {
      console.error('Error minimizing window:', error);
      return { success: false, error: getErrorMessage(error) };
    }
  });

  ipcMain.handle(IPC_CHANNELS.APP.MAXIMIZE, async () => {
    try {
      if (mainWindow && !mainWindow.isDestroyed()) {
        if (mainWindow.isMaximized()) {
          mainWindow.unmaximize();
        } else {
          mainWindow.maximize();
        }
        return { success: true };
      }
      return { success: false, error: 'Window not available' };
    } catch (error) {
      console.error('Error maximizing/unmaximizing window:', error);
      return { success: false, error: getErrorMessage(error) };
    }
  });

  ipcMain.handle(IPC_CHANNELS.APP.CLOSE, async () => {
    try {
      app.quit();
      return { success: true };
    } catch (error) {
      console.error('Error closing app:', error);
      return { success: false, error: getErrorMessage(error) };
    }
  });

  ipcMain.handle(IPC_CHANNELS.APP.RELOAD, async () => {
    try {
      if (mainWindow && !mainWindow.isDestroyed()) {
        mainWindow.reload();
        return { success: true };
      }
      return { success: false, error: 'Window not available' };
    } catch (error) {
      console.error('Error reloading window:', error);
      return { success: false, error: getErrorMessage(error) };
    }
  });

  ipcMain.handle(IPC_CHANNELS.APP.TOGGLE_DEVTOOLS, async () => {
    try {
      if (mainWindow && !mainWindow.isDestroyed()) {
        mainWindow.webContents.toggleDevTools();
        return { success: true };
      }
      return { success: false, error: 'Window not available' };
    } catch (error) {
      console.error('Error toggling dev tools:', error);
      return { success: false, error: getErrorMessage(error) };
    }
  });

  ipcMain.handle(IPC_CHANNELS.APP.GET_VERSION, async () => {
    try {
      return { success: true, data: app.getVersion() };
    } catch (error) {
      console.error('Error getting app version:', error);
      return { success: false, error: getErrorMessage(error) };
    }
  });

  // Safe scanner handler using Node.js fs traversal (no shell interpolation)
  ipcMain.handle('scanner:scan-node-modules', async (_event, scanPath: string) => {
    try {
      if (typeof scanPath !== 'string' || scanPath.trim().length === 0 || scanPath.includes('\0')) {
        throw new Error('Invalid scan path: must be a non-empty string');
      }

      const resolvedRoot = path.resolve(scanPath.trim());
      const rootStats = await fs.stat(resolvedRoot);
      if (!rootStats.isDirectory()) {
        throw new Error('Invalid scan path: must point to an existing directory');
      }

      const modulePaths = await findNodeModulesDirs(resolvedRoot, 100);
      const results: Array<{ path: string; size: number; lastModified: Date }> = [];

      for (const modulePath of modulePaths) {
        try {
          const stats = await fs.lstat(modulePath);
          const size = await computeDirectorySize(modulePath);
          results.push({
            path: modulePath,
            size,
            lastModified: stats.mtime
          });
        } catch (err) {
          console.error('Error processing path:', modulePath, err);
        }
      }

      return results;
    } catch (error) {
      console.error('Scan error:', error);
      throw error;
    }
  });

  ipcMain.handle('scanner:delete-node-modules', async (_event, paths: string[], permanent = false) => {
    if (!Array.isArray(paths)) {
      throw new Error('Invalid paths: expected an array of directory paths');
    }

    const results: Array<{ path: string; success: boolean; error?: string }> = [];

    for (const modulePath of paths) {
      try {
        if (typeof modulePath !== 'string' || modulePath.trim().length === 0 || modulePath.includes('\0')) {
          throw new Error('Invalid path: must be a non-empty string');
        }

        const resolved = path.resolve(modulePath.trim());

        if (path.basename(resolved) !== 'node_modules') {
          throw new Error('Refusing to delete path: target must be a node_modules directory');
        }

        if (isSystemPath(resolved)) {
          throw new Error('Refusing to delete path inside a protected system directory');
        }

        if (permanent === true) {
          await fs.rm(resolved, { recursive: true, force: true });
        } else {
          await shell.trashItem(resolved);
        }

        results.push({ path: modulePath, success: true });
      } catch (error) {
        console.error('Error deleting:', modulePath, error);
        results.push({ path: modulePath, success: false, error: getErrorMessage(error) });
      }
    }

    return results;
  });
}

function createWindow() {
  const win = new BrowserWindow({
    width: 1200,
    height: 800,
    webPreferences: {
      preload: path.join(__dirname, '..', 'preload', 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false, // Required for preload script access
      webSecurity: true,
      allowRunningInsecureContent: false,
      experimentalFeatures: false
    },
    titleBarStyle: 'hiddenInset',
    backgroundColor: '#ffffff',
    show: false,
    trafficLightPosition: { x: 10, y: 10 }
  });

  mainWindow = win;

  // Initialize service factory
  ServiceFactory.getInstance();

  // Initialize IPC handlers only once
  registerIpcHandlers();

  // Load the app
  if (process.env.NODE_ENV === 'development') {
    win.loadURL('http://localhost:3000').catch((error) => {
      console.error('Failed to load development URL:', getErrorMessage(error));
    });
    win.webContents.openDevTools();
  } else {
    win.loadFile(path.join(__dirname, '../renderer/index.html')).catch((error) => {
      console.error('Failed to load renderer file:', getErrorMessage(error));
    });
  }

  win.once('ready-to-show', () => {
    if (!win.isDestroyed()) {
      win.show();
    }
  });

  win.on('closed', () => {
    if (mainWindow === win) {
      mainWindow = null;
    }
  });

  // Error handling for renderer process
  win.webContents.on('render-process-gone', (_event, details) => {
    console.error('Renderer process gone:', details);
    if (details.reason !== 'clean-exit') {
      if (!win.isDestroyed()) {
        win.destroy();
      }
      createWindow();
    }
  });

  win.webContents.on('unresponsive', () => {
    console.warn('Renderer process became unresponsive');
  });

  win.webContents.on('responsive', () => {
    console.info('Renderer process became responsive again');
  });

  // Security: prevent new window creation
  win.webContents.setWindowOpenHandler(({ url }) => {
    console.warn('Blocked window.open attempt:', url);
    return { action: 'deny' };
  });
}

app.whenReady().then(createWindow).catch((error) => {
  console.error('Failed to initialize app:', getErrorMessage(error));
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('activate', () => {
  if (mainWindow === null) {
    createWindow();
  }
});

// Global error handling
process.on('uncaughtException', (error) => {
  console.error('Uncaught exception in main process:', error);
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('Unhandled rejection in main process:', reason, 'from promise:', promise);
});