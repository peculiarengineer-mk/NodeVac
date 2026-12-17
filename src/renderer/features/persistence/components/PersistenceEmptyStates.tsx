import React from 'react';
import { EmptyState } from '../../../components/EmptyState';
import { Button } from '../../../components/Button';

interface PersistenceEmptyStatesProps {
  onCreateBackup?: () => void;
  onImportBackup?: () => void;
  onRefresh?: () => void;
  onGoToScanner?: () => void;
  onGoToSettings?: () => void;
}

export const NoBackupsEmptyState: React.FC<Pick<PersistenceEmptyStatesProps, 'onCreateBackup' | 'onGoToScanner'>> = ({
  onCreateBackup,
  onGoToScanner
}) => (
  <EmptyState
    illustration="database"
    title="No backups created yet"
    description="Create your first backup to preserve your scan results and application settings. Backups help you restore your work and sync across devices."
    size="lg"
    actions={
      <div className="flex flex-col sm:flex-row gap-3">
        {onGoToScanner && (
          <Button
            variant="secondary"
            onClick={onGoToScanner}
            icon={
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            }
          >
            Start Scanning
          </Button>
        )}
        {onCreateBackup && (
          <Button
            variant="primary"
            onClick={onCreateBackup}
            icon={
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M9 19l3 3m0 0l3-3m-3 3V10" />
              </svg>
            }
          >
            Create Backup
          </Button>
        )}
      </div>
    }
  />
);

export const NoSessionsEmptyState: React.FC<Pick<PersistenceEmptyStatesProps, 'onGoToScanner' | 'onRefresh'>> = ({
  onGoToScanner,
  onRefresh
}) => (
  <EmptyState
    illustration="document"
    title="No sessions found"
    description="Session history will appear here once you start scanning. Sessions help you track your scanning activity and results over time."
    size="md"
    actions={
      <div className="flex flex-col sm:flex-row gap-3">
        {onGoToScanner && (
          <Button
            variant="primary"
            onClick={onGoToScanner}
            icon={
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            }
          >
            Start Scanning
          </Button>
        )}
        {onRefresh && (
          <Button
            variant="secondary"
            onClick={onRefresh}
            icon={
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
            }
          >
            Refresh
          </Button>
        )}
      </div>
    }
  />
);

export const NoDataToExploreEmptyState: React.FC<Pick<PersistenceEmptyStatesProps, 'onGoToScanner'>> = ({
  onGoToScanner
}) => (
  <EmptyState
    illustration="folder"
    title="No data to explore"
    description="There's no data available to explore yet. Start by running a scan to generate data that you can then explore and analyze."
    size="md"
    actions={
      onGoToScanner && (
        <Button
          variant="primary"
          onClick={onGoToScanner}
          icon={
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
          }
        >
          Run Your First Scan
        </Button>
      )
    }
  />
);

export const BackupInProgressState: React.FC<{
  currentItem?: string;
  progress?: number;
  onCancel?: () => void;
}> = ({
  currentItem = "Creating backup...",
  progress,
  onCancel
}) => (
  <EmptyState
    icon={
      <div className="relative w-16 h-16">
        <div className="absolute inset-0 border-4 border-gray-200 dark:border-gray-700 rounded-full"></div>
        <div className="absolute inset-0 border-4 border-transparent border-t-blue-500 rounded-full animate-spin"></div>
        <div className="absolute inset-0 flex items-center justify-center">
          <svg className="w-6 h-6 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M9 19l3 3m0 0l3-3m-3 3V10" />
          </svg>
        </div>
      </div>
    }
    title="Creating backup..."
    description={
      <div className="space-y-2">
        <div className="text-sm">
          {currentItem}
        </div>
        {typeof progress === 'number' && (
          <div className="w-64 mx-auto">
            <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
              <div
                className="bg-blue-500 h-2 rounded-full transition-all duration-300 ease-out"
                style={{ width: `${Math.min(100, Math.max(0, progress))}%` }}
              />
            </div>
            <div className="text-center text-sm text-gray-600 dark:text-gray-400 mt-1">
              {Math.round(progress)}% complete
            </div>
          </div>
        )}
      </div>
    }
    actions={
      onCancel && (
        <Button
          variant="secondary"
          onClick={onCancel}
          icon={
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          }
        >
          Cancel
        </Button>
      )
    }
  />
);

export const RestoreInProgressState: React.FC<{
  currentItem?: string;
  progress?: number;
  onCancel?: () => void;
}> = ({
  currentItem = "Restoring from backup...",
  progress,
  onCancel
}) => (
  <EmptyState
    icon={
      <div className="relative w-16 h-16">
        <div className="absolute inset-0 border-4 border-gray-200 dark:border-gray-700 rounded-full"></div>
        <div className="absolute inset-0 border-4 border-transparent border-t-green-500 rounded-full animate-spin"></div>
        <div className="absolute inset-0 flex items-center justify-center">
          <svg className="w-6 h-6 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
          </svg>
        </div>
      </div>
    }
    title="Restoring backup..."
    description={
      <div className="space-y-2">
        <div className="text-sm">
          {currentItem}
        </div>
        {typeof progress === 'number' && (
          <div className="w-64 mx-auto">
            <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
              <div
                className="bg-green-500 h-2 rounded-full transition-all duration-300 ease-out"
                style={{ width: `${Math.min(100, Math.max(0, progress))}%` }}
              />
            </div>
            <div className="text-center text-sm text-gray-600 dark:text-gray-400 mt-1">
              {Math.round(progress)}% complete
            </div>
          </div>
        )}
      </div>
    }
    actions={
      onCancel && (
        <Button
          variant="secondary"
          onClick={onCancel}
          icon={
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          }
        >
          Cancel
        </Button>
      )
    }
  />
);

export const BackupCorruptedEmptyState: React.FC<{
  onSelectDifferentBackup?: () => void;
  onContactSupport?: () => void;
}> = ({
  onSelectDifferentBackup,
  onContactSupport
}) => (
  <EmptyState
    icon={
      <div className="w-16 h-16 bg-red-100 dark:bg-red-900 rounded-full flex items-center justify-center">
        <svg className="w-8 h-8 text-red-600 dark:text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      </div>
    }
    title="Backup file is corrupted"
    description="The selected backup file appears to be corrupted or incompatible. Please try selecting a different backup file or contact support for assistance."
    actions={
      <div className="flex flex-col sm:flex-row gap-3">
        {onSelectDifferentBackup && (
          <Button
            variant="primary"
            onClick={onSelectDifferentBackup}
            icon={
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-5l-2-2H5a2 2 0 00-2 2z" />
              </svg>
            }
          >
            Select Different Backup
          </Button>
        )}
        {onContactSupport && (
          <Button
            variant="secondary"
            onClick={onContactSupport}
            icon={
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
              </svg>
            }
          >
            Get Help
          </Button>
        )}
      </div>
    }
  />
);

export const SyncFailedEmptyState: React.FC<{
  error?: string;
  onRetry?: () => void;
  onGoToSettings?: () => void;
}> = ({
  error = "Failed to sync with remote storage",
  onRetry,
  onGoToSettings
}) => (
  <EmptyState
    icon={
      <div className="w-16 h-16 bg-yellow-100 dark:bg-yellow-900 rounded-full flex items-center justify-center">
        <svg className="w-8 h-8 text-yellow-600 dark:text-yellow-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      </div>
    }
    title="Sync failed"
    description={error}
    actions={
      <div className="flex flex-col sm:flex-row gap-3">
        {onRetry && (
          <Button
            variant="primary"
            onClick={onRetry}
            icon={
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
            }
          >
            Try Again
          </Button>
        )}
        {onGoToSettings && (
          <Button
            variant="secondary"
            onClick={onGoToSettings}
            icon={
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
            }
          >
            Check Settings
          </Button>
        )}
      </div>
    }
  />
);