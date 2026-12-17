import React from 'react';
import { EmptyState } from '../../../components/EmptyState';
import { Button } from '../../../components/Button';

interface DeletionEmptyStatesProps {
  onAddItems?: () => void;
  onGoToScanner?: () => void;
  onRefresh?: () => void;
  onClearHistory?: () => void;
}

export const EmptyDeletionQueueState: React.FC<Pick<DeletionEmptyStatesProps, 'onAddItems' | 'onGoToScanner'>> = ({
  onAddItems,
  onGoToScanner
}) => (
  <EmptyState
    illustration="trash"
    title="Deletion queue is empty"
    description="Add files and directories to the queue to safely delete them with backup and recovery options"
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
            Find Files to Delete
          </Button>
        )}
        {onAddItems && (
          <Button
            variant="secondary"
            onClick={onAddItems}
            icon={
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
              </svg>
            }
          >
            Add Files
          </Button>
        )}
      </div>
    }
  />
);

export const EmptyDeletionHistoryState: React.FC<Pick<DeletionEmptyStatesProps, 'onGoToScanner'>> = ({
  onGoToScanner
}) => (
  <EmptyState
    illustration="document"
    title="No deletion history"
    description="Your deletion history will appear here once you start deleting files. All operations are logged for your safety."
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
          Start Scanning
        </Button>
      )
    }
  />
);

export const NoRecoverableItemsState: React.FC<Pick<DeletionEmptyStatesProps, 'onRefresh'>> = ({
  onRefresh
}) => (
  <EmptyState
    illustration="folder"
    title="No recoverable items"
    description="There are currently no items available for recovery. Deleted items may have been permanently removed or the backup location is empty."
    size="md"
    actions={
      onRefresh && (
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
      )
    }
  />
);

export const DeletionInProgressState: React.FC<{
  currentFile?: string;
  progress?: number;
  onCancel?: () => void;
}> = ({
  currentFile = "Processing...",
  progress,
  onCancel
}) => (
  <EmptyState
    icon={
      <div className="relative w-16 h-16">
        <div className="absolute inset-0 border-4 border-gray-200 dark:border-gray-700 rounded-full"></div>
        <div className="absolute inset-0 border-4 border-transparent border-t-red-500 rounded-full animate-spin"></div>
        <div className="absolute inset-0 flex items-center justify-center">
          <svg className="w-6 h-6 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
          </svg>
        </div>
      </div>
    }
    title="Deleting files..."
    description={
      <div className="space-y-2">
        <div className="text-sm">
          Currently processing: <span className="font-medium">{currentFile}</span>
        </div>
        {typeof progress === 'number' && (
          <div className="w-64 mx-auto">
            <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
              <div
                className="bg-red-500 h-2 rounded-full transition-all duration-300 ease-out"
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

export const DeletionSuccessState: React.FC<{
  deletedCount: number;
  onViewHistory?: () => void;
  onContinue?: () => void;
}> = ({
  deletedCount,
  onViewHistory,
  onContinue
}) => (
  <EmptyState
    icon={
      <div className="w-16 h-16 bg-green-100 dark:bg-green-900 rounded-full flex items-center justify-center">
        <svg className="w-8 h-8 text-green-600 dark:text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
        </svg>
      </div>
    }
    title="Deletion completed successfully"
    description={`Successfully deleted ${deletedCount} ${deletedCount === 1 ? 'item' : 'items'}. All operations have been logged and backups created where possible.`}
    size="md"
    actions={
      <div className="flex flex-col sm:flex-row gap-3">
        {onViewHistory && (
          <Button
            variant="secondary"
            onClick={onViewHistory}
            icon={
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            }
          >
            View History
          </Button>
        )}
        {onContinue && (
          <Button
            variant="primary"
            onClick={onContinue}
            icon={
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
              </svg>
            }
          >
            Continue
          </Button>
        )}
      </div>
    }
  />
);

export const DeletionErrorState: React.FC<{
  error?: string;
  onRetry?: () => void;
  onViewLogs?: () => void;
}> = ({
  error = "An error occurred during deletion",
  onRetry,
  onViewLogs
}) => (
  <EmptyState
    icon={
      <div className="w-16 h-16 bg-red-100 dark:bg-red-900 rounded-full flex items-center justify-center">
        <svg className="w-8 h-8 text-red-600 dark:text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
        </svg>
      </div>
    }
    title="Deletion failed"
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
        {onViewLogs && (
          <Button
            variant="secondary"
            onClick={onViewLogs}
            icon={
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
            }
          >
            View Logs
          </Button>
        )}
      </div>
    }
  />
);