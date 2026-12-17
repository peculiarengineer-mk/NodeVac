import React, { useState, useEffect } from 'react';
import { Card } from '../../components/Card';
import { Button } from '../../components/Button';
import { Alert } from '../../components/Alert';
import { StateManager } from './components/StateManager';
import { SyncSettings } from './components/SyncSettings';
import { BackupRestore } from './components/BackupRestore';
import { SessionHistory } from './components/SessionHistory';
import { DataExplorer } from './components/DataExplorer';
import { 
  NoBackupsEmptyState, 
  NoSessionsEmptyState, 
  NoDataToExploreEmptyState,
  BackupInProgressState,
  RestoreInProgressState 
} from './components/PersistenceEmptyStates';
import { DashboardCardSkeleton } from '../../components/CardSkeleton';
import { usePersistenceStore } from './stores/persistenceStore';
import { usePersistence } from './hooks/usePersistence';
import { 
  CloudArrowUpIcon, 
  CircleStackIcon, 
  ArrowPathIcon,
  ClockIcon,
  CogIcon 
} from '@heroicons/react/24/outline';

export const Persistence: React.FC = () => {
  const {
    states,
    syncConfig,
    backups,
    sessions,
    isSyncing,
    lastSyncTime,
    setSyncConfig,
    addState,
    updateState,
    removeState
  } = usePersistenceStore();

  const {
    syncData,
    createBackup,
    restoreBackup,
    exportData,
    importData,
    clearAllData
  } = usePersistence();

  const [activeTab, setActiveTab] = useState<'states' | 'sync' | 'backup' | 'sessions' | 'explorer'>('states');
  const [selectedBackup, setSelectedBackup] = useState<string | null>(null);
  const [showClearConfirm, setShowClearConfirm] = useState(false);
  const [isCreatingBackup, setIsCreatingBackup] = useState(false);
  const [isRestoring, setIsRestoring] = useState(false);
  const [operationProgress, setOperationProgress] = useState<number | undefined>();

  useEffect(() => {
    // Auto-sync if enabled
    if (syncConfig.autoSync && syncConfig.interval > 0) {
      const interval = setInterval(() => {
        syncData();
      }, syncConfig.interval * 60 * 1000);
      
      return () => clearInterval(interval);
    }
  }, [syncConfig, syncData]);

  const handleManualSync = async () => {
    await syncData();
  };

  const handleClearAll = async () => {
    if (showClearConfirm) {
      await clearAllData();
      setShowClearConfirm(false);
    }
  };

  const getTabIcon = (tab: string) => {
    switch (tab) {
      case 'states': return <CircleStackIcon className="w-5 h-5" />;
      case 'sync': return <ArrowPathIcon className="w-5 h-5" />;
      case 'backup': return <CloudArrowUpIcon className="w-5 h-5" />;
      case 'sessions': return <ClockIcon className="w-5 h-5" />;
      case 'explorer': return <CogIcon className="w-5 h-5" />;
      default: return null;
    }
  };

  return (
    <div className="persistence-container">
      <div className="persistence-header">
        <h1 className="text-2xl font-bold">Data Persistence</h1>
        <p className="text-sm text-gray-500 dark:text-gray-400">
          Manage application state, backups, and synchronization
        </p>
      </div>

      <div className="persistence-stats">
        <Card className="stat-card">
          <div className="stat-value">{states.length}</div>
          <div className="stat-label">Saved States</div>
        </Card>
        <Card className="stat-card">
          <div className="stat-value">{backups.length}</div>
          <div className="stat-label">Backups</div>
        </Card>
        <Card className="stat-card">
          <div className="stat-value">{sessions.length}</div>
          <div className="stat-label">Sessions</div>
        </Card>
        <Card className="stat-card">
          <div className="stat-value">
            {lastSyncTime ? new Date(lastSyncTime).toLocaleTimeString() : 'Never'}
          </div>
          <div className="stat-label">Last Sync</div>
        </Card>
      </div>

      {isSyncing && (
        <Alert type="info" className="mb-4">
          <div className="flex items-center">
            <ArrowPathIcon className="w-5 h-5 mr-2 animate-spin" />
            Synchronizing data...
          </div>
        </Alert>
      )}

      <div className="persistence-tabs">
        <div className="tab-list">
          {['states', 'sync', 'backup', 'sessions', 'explorer'].map((tab) => (
            <button
              key={tab}
              className={`tab-button ${activeTab === tab ? 'active' : ''}`}
              onClick={() => setActiveTab(tab as any)}
            >
              {getTabIcon(tab)}
              <span className="capitalize">{tab}</span>
            </button>
          ))}
        </div>

        <div className="tab-content">
          {activeTab === 'states' && (
            <StateManager
              states={states}
              onAdd={addState}
              onUpdate={updateState}
              onRemove={removeState}
            />
          )}

          {activeTab === 'sync' && (
            <SyncSettings
              config={syncConfig}
              onUpdate={setSyncConfig}
              onManualSync={handleManualSync}
              lastSyncTime={lastSyncTime}
            />
          )}

          {activeTab === 'backup' && (
            <>
              {isCreatingBackup ? (
                <BackupInProgressState 
                  progress={operationProgress}
                  onCancel={() => setIsCreatingBackup(false)}
                />
              ) : isRestoring ? (
                <RestoreInProgressState 
                  progress={operationProgress}
                  onCancel={() => setIsRestoring(false)}
                />
              ) : backups.length > 0 ? (
                <BackupRestore
                  backups={backups}
                  selectedBackup={selectedBackup}
                  onSelectBackup={setSelectedBackup}
                  onCreateBackup={async () => {
                    setIsCreatingBackup(true);
                    setOperationProgress(0);
                    try {
                      await createBackup();
                    } finally {
                      setIsCreatingBackup(false);
                      setOperationProgress(undefined);
                    }
                  }}
                  onRestoreBackup={async (backupId) => {
                    setIsRestoring(true);
                    setOperationProgress(0);
                    try {
                      await restoreBackup(backupId);
                    } finally {
                      setIsRestoring(false);
                      setOperationProgress(undefined);
                    }
                  }}
                  onExport={exportData}
                  onImport={importData}
                />
              ) : (
                <NoBackupsEmptyState 
                  onCreateBackup={async () => {
                    setIsCreatingBackup(true);
                    try {
                      await createBackup();
                    } finally {
                      setIsCreatingBackup(false);
                    }
                  }}
                  onGoToScanner={() => {/* Navigate to scanner */}}
                />
              )}
            </>
          )}

          {activeTab === 'sessions' && (
            <>
              {sessions.length > 0 ? (
                <SessionHistory
                  sessions={sessions}
                  onRestore={(sessionId) => restoreBackup(sessionId)}
                />
              ) : (
                <NoSessionsEmptyState 
                  onGoToScanner={() => {/* Navigate to scanner */}}
                  onRefresh={() => {/* Refresh sessions */}}
                />
              )}
            </>
          )}

          {activeTab === 'explorer' && (
            <>
              {/* Check if there's any data to explore */}
              {states.length > 0 || backups.length > 0 || sessions.length > 0 ? (
                <DataExplorer />
              ) : (
                <NoDataToExploreEmptyState 
                  onGoToScanner={() => {/* Navigate to scanner */}}
                />
              )}
            </>
          )}
        </div>
      </div>

      {showClearConfirm && (
        <div className="confirm-dialog">
          <Card className="confirm-dialog-content">
            <h3 className="font-semibold mb-2">Clear All Data?</h3>
            <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
              This will permanently delete all saved states, backups, and session history.
              This action cannot be undone.
            </p>
            <div className="flex justify-end gap-2">
              <Button
                variant="secondary"
                onClick={() => setShowClearConfirm(false)}
              >
                Cancel
              </Button>
              <Button
                variant="danger"
                onClick={handleClearAll}
              >
                Clear All Data
              </Button>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
};