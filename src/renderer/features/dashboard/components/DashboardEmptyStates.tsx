import React from 'react';
import { EmptyState } from '../../../components/EmptyState';
import { Button } from '../../../components/Button';

interface DashboardEmptyStatesProps {
  onStartScanning?: () => void;
  onViewPersistence?: () => void;
  onViewDeletion?: () => void;
  onViewSettings?: () => void;
  onImportData?: () => void;
}

export const FirstTimeUserEmptyState: React.FC<Pick<DashboardEmptyStatesProps, 'onStartScanning' | 'onViewSettings'>> = ({
  onStartScanning,
  onViewSettings
}) => (
  <EmptyState
    illustration="folder"
    title="Welcome to NodeVac!"
    description="Get started by scanning your system for node_modules directories. NodeVac will help you clean up disk space by safely managing these often large directories."
    size="lg"
    actions={
      <div className="flex flex-col sm:flex-row gap-3">
        {onStartScanning && (
          <Button
            variant="primary"
            onClick={onStartScanning}
            icon={
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            }
          >
            Start Your First Scan
          </Button>
        )}
        {onViewSettings && (
          <Button
            variant="secondary"
            onClick={onViewSettings}
            icon={
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
            }
          >
            Configure Settings
          </Button>
        )}
      </div>
    }
  />
);

export const NoRecentActivityEmptyState: React.FC<Pick<DashboardEmptyStatesProps, 'onStartScanning' | 'onImportData'>> = ({
  onStartScanning,
  onImportData
}) => (
  <EmptyState
    illustration="document"
    title="No recent activity"
    description="Your dashboard will show recent scans, deletions, and statistics once you start using NodeVac. Begin by running a scan or importing existing data."
    size="md"
    actions={
      <div className="flex flex-col sm:flex-row gap-3">
        {onStartScanning && (
          <Button
            variant="primary"
            onClick={onStartScanning}
            icon={
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            }
          >
            Start Scanning
          </Button>
        )}
        {onImportData && (
          <Button
            variant="secondary"
            onClick={onImportData}
            icon={
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
              </svg>
            }
          >
            Import Data
          </Button>
        )}
      </div>
    }
  />
);

export const QuickActionsEmptyState: React.FC<DashboardEmptyStatesProps> = ({
  onStartScanning,
  onViewPersistence,
  onViewDeletion,
  onViewSettings
}) => (
  <EmptyState
    illustration="settings"
    title="Quick Actions"
    description="Get started with these common tasks. You can always access these features from the sidebar navigation."
    size="md"
    actions={
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 w-full max-w-md">
        {onStartScanning && (
          <Button
            variant="primary"
            onClick={onStartScanning}
            icon={
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            }
            fullWidth
          >
            Scan Files
          </Button>
        )}
        {onViewDeletion && (
          <Button
            variant="secondary"
            onClick={onViewDeletion}
            icon={
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
              </svg>
            }
            fullWidth
          >
            Manage Deletions
          </Button>
        )}
        {onViewPersistence && (
          <Button
            variant="secondary"
            onClick={onViewPersistence}
            icon={
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M9 19l3 3m0 0l3-3m-3 3V10" />
              </svg>
            }
            fullWidth
          >
            Backup & Sync
          </Button>
        )}
        {onViewSettings && (
          <Button
            variant="secondary"
            onClick={onViewSettings}
            icon={
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
            }
            fullWidth
          >
            Settings
          </Button>
        )}
      </div>
    }
  />
);

export const DataLoadingErrorEmptyState: React.FC<{
  onRetry?: () => void;
  onRefreshData?: () => void;
}> = ({
  onRetry,
  onRefreshData
}) => (
  <EmptyState
    icon={
      <div className="w-16 h-16 bg-red-100 dark:bg-red-900 rounded-full flex items-center justify-center">
        <svg className="w-8 h-8 text-red-600 dark:text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      </div>
    }
    title="Failed to load dashboard data"
    description="We encountered an error while loading your dashboard information. This might be due to a temporary issue or corrupted data."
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
        {onRefreshData && (
          <Button
            variant="secondary"
            onClick={onRefreshData}
            icon={
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
            }
          >
            Refresh Data
          </Button>
        )}
      </div>
    }
  />
);

// Onboarding helper component
export const OnboardingTipsEmptyState: React.FC<{
  onStartTour?: () => void;
  onSkipTour?: () => void;
}> = ({
  onStartTour,
  onSkipTour
}) => (
  <EmptyState
    icon={
      <div className="w-16 h-16 bg-blue-100 dark:bg-blue-900 rounded-full flex items-center justify-center">
        <svg className="w-8 h-8 text-blue-600 dark:text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      </div>
    }
    title="New to NodeVac?"
    description="Take a quick tour to learn how to scan for node_modules directories, manage deletions safely, and keep your data backed up."
    actions={
      <div className="flex flex-col sm:flex-row gap-3">
        {onStartTour && (
          <Button
            variant="primary"
            onClick={onStartTour}
            icon={
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14.828 14.828a4 4 0 01-5.656 0M9 10h1.01M15 10h1.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            }
          >
            Start Tour
          </Button>
        )}
        {onSkipTour && (
          <Button
            variant="ghost"
            onClick={onSkipTour}
            icon={
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
              </svg>
            }
          >
            Skip Tour
          </Button>
        )}
      </div>
    }
  />
);