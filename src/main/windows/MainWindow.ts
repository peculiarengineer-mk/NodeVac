import { BrowserWindow, app, shell } from 'electron';
import path from 'path';

export class MainWindow {
  private window: BrowserWindow | null = null;
  private isDev = process.env.NODE_ENV === 'development';

  constructor() {
    this.createWindow();
  }

  private createWindow(): void {
    this.window = new BrowserWindow({
      width: 1400,
      height: 900,
      minWidth: 1000,
      minHeight: 600,
      title: 'NodeVac',
      icon: path.join(__dirname, '../../../public/icon.png'),
      webPreferences: {
        nodeIntegration: false,
        contextIsolation: true,
        preload: path.join(__dirname, '../preload/preload.js')
      },
      frame: process.platform === 'darwin' ? true : true,
      titleBarStyle: process.platform === 'darwin' ? 'hiddenInset' : 'default',
      backgroundColor: '#1a1a1a',
      show: false
    });

    // Load the app
    if (this.isDev) {
      this.window.loadURL('http://localhost:3000');
      this.window.webContents.openDevTools();
    } else {
      this.window.loadFile(path.join(__dirname, '../../renderer/index.html'));
    }

    // Window events
    this.window.once('ready-to-show', () => {
      this.window?.show();
    });

    this.window.on('closed', () => {
      this.window = null;
    });

    // Handle external links
    this.window.webContents.setWindowOpenHandler(({ url }) => {
      shell.openExternal(url);
      return { action: 'deny' };
    });
  }

  getWindow(): BrowserWindow | null {
    return this.window;
  }

  focus(): void {
    if (this.window) {
      if (this.window.isMinimized()) {
        this.window.restore();
      }
      this.window.focus();
    }
  }
}

// Export singleton instance
export const mainWindow = new MainWindow();