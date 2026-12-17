import React from 'react';
import { Card } from '../../../components/Card';
import { Input } from '../../../components/Input';
import { Button } from '../../../components/Button';
import { 
  ShieldCheckIcon, 
  ExclamationTriangleIcon,
  FolderOpenIcon,
  ClockIcon
} from '@heroicons/react/24/outline';

interface SafetySettingsType {
  confirmBeforeDelete: boolean;
  moveToTrash: boolean;
  createBackup: boolean;
  backupLocation: string;
  retentionDays: number;
  protectedPaths: string[];
  skipSystemFiles: boolean;
  maxBatchSize: number;
}

interface SafetySettingsProps {
  settings: SafetySettingsType;
  onUpdate: (settings: Partial<SafetySettingsType>) => void;
}

export const SafetySettings: React.FC<SafetySettingsProps> = ({
  settings,
  onUpdate
}) => {
  const [newProtectedPath, setNewProtectedPath] = React.useState('');

  const addProtectedPath = () => {
    if (newProtectedPath && !settings.protectedPaths.includes(newProtectedPath)) {
      onUpdate({
        protectedPaths: [...settings.protectedPaths, newProtectedPath]
      });
      setNewProtectedPath('');
    }
  };

  const removeProtectedPath = (path: string) => {
    onUpdate({
      protectedPaths: settings.protectedPaths.filter(p => p !== path)
    });
  };

  return (
    <div className="safety-settings">
      <Card className="mb-6">
        <div className="flex items-start mb-4">
          <ShieldCheckIcon className="w-6 h-6 text-blue-500 mr-3 mt-1" />
          <div>
            <h3 className="text-lg font-semibold">General Safety</h3>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
              Configure safety measures for deletion operations
            </p>
          </div>
        </div>

        <div className="settings-group">
          <label className="setting-item">
            <input
              type="checkbox"
              checked={settings.confirmBeforeDelete}
              onChange={(e) => onUpdate({ confirmBeforeDelete: e.target.checked })}
              className="checkbox"
            />
            <div className="setting-label">
              <span className="font-medium">Require confirmation</span>
              <span className="text-sm text-gray-500 block">
                Ask for confirmation before deleting files
              </span>
            </div>
          </label>

          <label className="setting-item">
            <input
              type="checkbox"
              checked={settings.moveToTrash}
              onChange={(e) => onUpdate({ moveToTrash: e.target.checked })}
              className="checkbox"
            />
            <div className="setting-label">
              <span className="font-medium">Move to trash</span>
              <span className="text-sm text-gray-500 block">
                Move files to system trash instead of permanent deletion
              </span>
            </div>
          </label>

          <label className="setting-item">
            <input
              type="checkbox"
              checked={settings.skipSystemFiles}
              onChange={(e) => onUpdate({ skipSystemFiles: e.target.checked })}
              className="checkbox"
            />
            <div className="setting-label">
              <span className="font-medium">Skip system files</span>
              <span className="text-sm text-gray-500 block">
                Automatically skip critical system files
              </span>
            </div>
          </label>
        </div>
      </Card>

      <Card className="mb-6">
        <div className="flex items-start mb-4">
          <FolderOpenIcon className="w-6 h-6 text-green-500 mr-3 mt-1" />
          <div>
            <h3 className="text-lg font-semibold">Backup Settings</h3>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
              Configure backup options for deleted files
            </p>
          </div>
        </div>

        <div className="settings-group">
          <label className="setting-item">
            <input
              type="checkbox"
              checked={settings.createBackup}
              onChange={(e) => onUpdate({ createBackup: e.target.checked })}
              className="checkbox"
            />
            <div className="setting-label">
              <span className="font-medium">Create backups</span>
              <span className="text-sm text-gray-500 block">
                Backup files before deletion for recovery
              </span>
            </div>
          </label>

          {settings.createBackup && (
            <>
              <div className="setting-item">
                <label className="block text-sm font-medium mb-2">
                  Backup Location
                </label>
                <div className="flex gap-2">
                  <Input
                    value={settings.backupLocation}
                    onChange={(e) => onUpdate({ backupLocation: e.target.value })}
                    placeholder="/path/to/backup"
                    className="flex-1"
                  />
                  <Button variant="secondary" size="sm">
                    Browse
                  </Button>
                </div>
              </div>

              <div className="setting-item">
                <label className="block text-sm font-medium mb-2">
                  Retention Period (days)
                </label>
                <Input
                  type="number"
                  value={settings.retentionDays}
                  onChange={(e) => onUpdate({ retentionDays: parseInt(e.target.value) })}
                  min="1"
                  max="365"
                  className="w-32"
                />
              </div>
            </>
          )}
        </div>
      </Card>

      <Card>
        <div className="flex items-start mb-4">
          <ExclamationTriangleIcon className="w-6 h-6 text-yellow-500 mr-3 mt-1" />
          <div>
            <h3 className="text-lg font-semibold">Protected Paths</h3>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
              Paths that cannot be deleted
            </p>
          </div>
        </div>

        <div className="protected-paths">
          <div className="flex gap-2 mb-4">
            <Input
              value={newProtectedPath}
              onChange={(e) => setNewProtectedPath(e.target.value)}
              placeholder="/path/to/protect"
              className="flex-1"
            />
            <Button onClick={addProtectedPath} size="sm">
              Add Path
            </Button>
          </div>

          {settings.protectedPaths.length > 0 ? (
            <div className="path-list">
              {settings.protectedPaths.map((path) => (
                <div key={path} className="path-item">
                  <span className="path-text">{path}</span>
                  <button
                    onClick={() => removeProtectedPath(path)}
                    className="remove-path"
                  >
                    Remove
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-gray-500 dark:text-gray-400">
              No protected paths configured
            </p>
          )}
        </div>

        <div className="setting-item mt-4">
          <label className="block text-sm font-medium mb-2">
            Maximum Batch Size
          </label>
          <Input
            type="number"
            value={settings.maxBatchSize}
            onChange={(e) => onUpdate({ maxBatchSize: parseInt(e.target.value) })}
            min="1"
            max="1000"
            className="w-32"
          />
          <span className="text-sm text-gray-500 ml-2">
            files per batch operation
          </span>
        </div>
      </Card>
    </div>
  );
};