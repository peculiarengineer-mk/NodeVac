import { autoUpdater } from 'electron-updater';
import { BrowserWindow, dialog, app } from 'electron';
import log from 'electron-log';

export class AutoUpdaterService {
  private mainWindow: BrowserWindow | null = null;
  
  constructor() {
    // Configure logging
    log.transports.file.level = 'info';
    autoUpdater.logger = log;
    
    // Configure update settings
    autoUpdater.autoDownload = false;
    autoUpdater.autoInstallOnAppQuit = true;
    
    this.setupEventHandlers();
  }

  public setMainWindow(window: BrowserWindow) {
    this.mainWindow = window;
  }

  public checkForUpdates() {
    autoUpdater.checkForUpdatesAndNotify();
  }

  private setupEventHandlers() {
    autoUpdater.on('checking-for-update', () => {
      this.sendStatusToWindow('Checking for updates...');
    });

    autoUpdater.on('update-available', (info) => {
      dialog.showMessageBox(this.mainWindow!, {
        type: 'info',
        title: 'Update Available',
        message: `Version ${info.version} is available. Would you like to download it?`,
        buttons: ['Download', 'Later'],
        defaultId: 0
      }).then((result) => {
        if (result.response === 0) {
          autoUpdater.downloadUpdate();
        }
      });
    });

    autoUpdater.on('update-not-available', (info) => {
      this.sendStatusToWindow('You have the latest version.');
    });

    autoUpdater.on('error', (err) => {
      this.sendStatusToWindow('Update error: ' + err);
      log.error('Update error:', err);
    });

    autoUpdater.on('download-progress', (progressObj) => {
      let message = `Download speed: ${progressObj.bytesPerSecond}`;
      message += ` - Downloaded ${progressObj.percent}%`;
      message += ` (${progressObj.transferred}/${progressObj.total})`;
      
      this.sendStatusToWindow(message);
      
      if (this.mainWindow) {
        this.mainWindow.setProgressBar(progressObj.percent / 100);
      }
    });

    autoUpdater.on('update-downloaded', (info) => {
      dialog.showMessageBox(this.mainWindow!, {
        type: 'info',
        title: 'Update Ready',
        message: 'Update downloaded. The application will restart to apply the update.',
        buttons: ['Restart Now', 'Later'],
        defaultId: 0
      }).then((result) => {
        if (result.response === 0) {
          autoUpdater.quitAndInstall();
        }
      });
    });
  }

  private sendStatusToWindow(text: string) {
    if (this.mainWindow) {
      this.mainWindow.webContents.send('update-status', text);
    }
    log.info(text);
  }
}