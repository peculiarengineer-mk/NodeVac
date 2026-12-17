export interface AppSettings {
  theme: 'light' | 'dark' | 'system';
  autoStart: boolean;
  minimizeToTray: boolean;
  notifications: boolean;
  language: string;
  windowBounds?: {
    x: number;
    y: number;
    width: number;
    height: number;
  };
}

export interface VacuumSession {
  id: string;
  startTime: Date;
  endTime?: Date;
  status: 'running' | 'completed' | 'error';
  stats: {
    filesScanned: number;
    filesDeleted: number;
    spaceFreed: number;
    errors: string[];
  };
}

export interface StoreSchema {
  settings: AppSettings;
  sessions: VacuumSession[];
  lastScanDate?: string;
  totalSpaceFreed: number;
  version: string;
}

export const defaultSettings: AppSettings = {
  theme: 'system',
  autoStart: false,
  minimizeToTray: true,
  notifications: true,
  language: 'en'
};

export const defaultStoreData: StoreSchema = {
  settings: defaultSettings,
  sessions: [],
  totalSpaceFreed: 0,
  version: '1.0.0'
};