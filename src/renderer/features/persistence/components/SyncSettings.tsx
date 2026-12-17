import React, { useState } from 'react';
import { Card } from '../../../components/Card';
import { Button } from '../../../components/Button';
import { Input } from '../../../components/Input';
import { Alert } from '../../../components/Alert';
import { 
  ArrowPathIcon, 
  CloudIcon,
  ClockIcon,
  CheckCircleIcon,
  ExclamationTriangleIcon
} from '@heroicons/react/24/outline';

interface SyncConfig {
  enabled: boolean;
  autoSync: boolean;
  interval: number; // minutes
  provider: 'local' | 'cloud' | 'custom';
  endpoint?: string;
  apiKey?: string;
  lastSync?: Date;
  conflictResolution: 'local' | 'remote' | 'merge' | 'ask';
}

interface SyncSettingsProps {
  config: SyncConfig;
  onUpdate: (config: Partial<SyncConfig>) => void;
  onManualSync: () => Promise<void>;
  lastSyncTime: Date | null;
}

export const SyncSettings: React.FC<SyncSettingsProps> = ({
  config,
  onUpdate,
  onManualSync,
  lastSyncTime
}) => {
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncStatus, setSyncStatus] = useState<{
    type: 'success' | 'error' | 'warning';
    message: string;
  } | null>(null);

  const handleSync = async () => {
    setIsSyncing(true);
    setSyncStatus(null);
    
    try {
      await onManualSync();
      setSyncStatus({
        type: 'success',
        message: 'Data synchronized successfully'
      });
    } catch (error) {
      setSyncStatus({
        type: 'error',
        message: `Sync failed: ${error.message}`
      });
    } finally {
      setIsSyncing(false);
    }
  };

  const getTimeSinceSync = () => {
    if (!lastSyncTime) return 'Never';
    
    const now = new Date();
    const diff = now.getTime() - new Date(lastSyncTime).getTime();
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(minutes / 60);
    const days = Math.floor(hours / 24);
    
    if (days > 0) return `${days} day${days > 1 ? 's' : ''} ago`;
    if (hours > 0) return `${hours} hour${hours > 1 ? 's' : ''} ago`;
    if (minutes > 0) return `${minutes} minute${minutes > 1 ? 's' : ''} ago`;
    return 'Just now';
  };

  return (
    <div className="sync-settings">
      <Card className="mb-4">
        <div className="sync-status">
          <div className="status-header">
            <CloudIcon className="w-8 h-8 text-blue-500" />
            <div className="status-info">
              <h3 className="text-lg font-semibold">Sync Status</h3>
              <p className="text-sm text-gray-500 dark:text-gray-400">
                Last synced: {getTimeSinceSync()}
              </p>
            </div>
            <Button
              onClick={handleSync}
              disabled={isSyncing || !config.enabled}
              variant="primary"
            >
              {isSyncing ? (
                <>
                  <ArrowPathIcon className="w-4 h-4 mr-2 animate-spin" />
                  Syncing...
                </>
              ) : (
                <>
                  <ArrowPathIcon className="w-4 h-4 mr-2" />
                  Sync Now
                </>
              )}
            </Button>
          </div>

          {syncStatus && (
            <Alert 
              type={syncStatus.type} 
              className="mt-4"
              onClose={() => setSyncStatus(null)}
            >
              {syncStatus.message}
            </Alert>
          )}
        </div>
      </Card>

      <Card className="mb-4">
        <h3 className="text-lg font-semibold mb-4">General Settings</h3>
        
        <div className="settings-group">
          <label className="setting-item">
            <input
              type="checkbox"
              checked={config.enabled}
              onChange={(e) => onUpdate({ enabled: e.target.checked })}
              className="checkbox"
            />
            <div className="setting-label">
              <span className="font-medium">Enable Sync</span>
              <span className="text-sm text-gray-500 block">
                Synchronize data across devices
              </span>
            </div>
          </label>

          <label className="setting-item">
            <input
              type="checkbox"
              checked={config.autoSync}
              onChange={(e) => onUpdate({ autoSync: e.target.checked })}
              disabled={!config.enabled}
              className="checkbox"
            />
            <div className="setting-label">
              <span className="font-medium">Auto Sync</span>
              <span className="text-sm text-gray-500 block">
                Automatically sync at regular intervals
              </span>
            </div>
          </label>

          {config.autoSync && config.enabled && (
            <div className="setting-item">
              <label className="block text-sm font-medium mb-2">
                Sync Interval (minutes)
              </label>
              <Input
                type="number"
                value={config.interval}
                onChange={(e) => onUpdate({ interval: parseInt(e.target.value) })}
                min="1"
                max="1440"
                className="w-32"
              />
            </div>
          )}
        </div>
      </Card>

      <Card className="mb-4">
        <h3 className="text-lg font-semibold mb-4">Sync Provider</h3>
        
        <div className="provider-options">
          {['local', 'cloud', 'custom'].map((provider) => (
            <label key={provider} className="provider-option">
              <input
                type="radio"
                name="provider"
                value={provider}
                checked={config.provider === provider}
                onChange={(e) => onUpdate({ provider: e.target.value as any })}
                disabled={!config.enabled}
              />
              <div className="provider-details">
                <span className="provider-name capitalize">{provider}</span>
                <span className="provider-description">
                  {provider === 'local' && 'Sync with local file system'}
                  {provider === 'cloud' && 'Sync with cloud storage'}
                  {provider === 'custom' && 'Custom sync endpoint'}
                </span>
              </div>
            </label>
          ))}
        </div>

        {config.provider === 'custom' && config.enabled && (
          <div className="custom-settings mt-4">
            <div className="setting-item">
              <label className="block text-sm font-medium mb-2">
                Endpoint URL
              </label>
              <Input
                value={config.endpoint || ''}
                onChange={(e) => onUpdate({ endpoint: e.target.value })}
                placeholder="https://api.example.com/sync"
                className="w-full"
              />
            </div>
            
            <div className="setting-item mt-3">
              <label className="block text-sm font-medium mb-2">
                API Key
              </label>
              <Input
                type="password"
                value={config.apiKey || ''}
                onChange={(e) => onUpdate({ apiKey: e.target.value })}
                placeholder="Enter your API key"
                className="w-full"
              />
            </div>
          </div>
        )}
      </Card>

      <Card>
        <h3 className="text-lg font-semibold mb-4">Conflict Resolution</h3>
        
        <div className="resolution-options">
          {[
            { value: 'local', label: 'Keep Local', desc: 'Always keep local changes' },
            { value: 'remote', label: 'Keep Remote', desc: 'Always use remote version' },
            { value: 'merge', label: 'Auto Merge', desc: 'Automatically merge changes' },
            { value: 'ask', label: 'Ask Me', desc: 'Ask for each conflict' }
          ].map((option) => (
            <label key={option.value} className="resolution-option">
              <input
                type="radio"
                name="conflict"
                value={option.value}
                checked={config.conflictResolution === option.value}
                onChange={(e) => onUpdate({ conflictResolution: e.target.value as any })}
                disabled={!config.enabled}
              />
              <div className="option-details">
                <span className="option-label">{option.label}</span>
                <span className="option-desc">{option.desc}</span>
              </div>
            </label>
          ))}
        </div>
      </Card>
    </div>
  );
};