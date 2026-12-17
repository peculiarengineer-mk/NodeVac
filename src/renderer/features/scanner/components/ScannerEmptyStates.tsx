import React from 'react';
import { EmptyState } from '../../../components/EmptyState';
import { Button } from '../../../components/Button';

interface ScannerEmptyStatesProps {
  onStartScan?: () => void;
  onClearFilters?: () => void;
  onSelectDirectory?: () => void;
}

export const NoScansYetEmptyState: React.FC<Pick<ScannerEmptyStatesProps, 'onStartScan' | 'onSelectDirectory'>> = ({
  onStartScan,
  onSelectDirectory
}) => (
  <EmptyState
    illustration="search"
    title="Ready to scan for node_modules"
    description="Configure your scan settings and start searching for node_modules directories to clean up disk space"
    size="lg"
    actions={
      <div className="flex flex-col sm:flex-row gap-3">
        {onSelectDirectory && (
          <Button
            variant="secondary"
            onClick={onSelectDirectory}
            icon={
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-5l-2-2H5a2 2 0 00-2 2z" />
              </svg>
            }
          >
            Select Directory
          </Button>
        )}
        {onStartScan && (
          <Button
            variant="primary"
            onClick={onStartScan}
            icon={
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            }
          >
            Start Scan
          </Button>
        )}
      </div>
    }
  />
);

export const NoResultsFoundEmptyState: React.FC<Pick<ScannerEmptyStatesProps, 'onClearFilters'>> = ({
  onClearFilters
}) => (
  <EmptyState
    illustration="folder"
    title="No results match your filters"
    description="Try adjusting your search criteria or clearing the applied filters to see more results"
    actions={
      onClearFilters && (
        <Button
          variant="primary"
          onClick={onClearFilters}
          icon={
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z" />
            </svg>
          }
        >
          Clear Filters
        </Button>
      )
    }
  />
);

export const NoNodeModulesFoundEmptyState: React.FC<Pick<ScannerEmptyStatesProps, 'onStartScan'>> = ({
  onStartScan
}) => (
  <EmptyState
    illustration="folder"
    title="No node_modules found"
    description="Great! Your selected directory doesn't contain any node_modules folders. Your system is clean!"
    size="md"
    actions={
      onStartScan && (
        <div className="flex flex-col sm:flex-row gap-3">
          <Button
            variant="secondary"
            onClick={onStartScan}
            icon={
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
            }
          >
            Scan Again
          </Button>
          <Button
            variant="primary"
            onClick={() => window.close()}
            icon={
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            }
          >
            All Done
          </Button>
        </div>
      )
    }
  />
);

export const ScanErrorEmptyState: React.FC<{ 
  error?: string; 
  onRetry?: () => void; 
  onGoBack?: () => void; 
}> = ({
  error = "An error occurred while scanning",
  onRetry,
  onGoBack
}) => (
  <EmptyState
    icon={
      <svg className="w-full h-full" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
      </svg>
    }
    title="Scan Failed"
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
        {onGoBack && (
          <Button
            variant="secondary"
            onClick={onGoBack}
            icon={
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
              </svg>
            }
          >
            Go Back
          </Button>
        )}
      </div>
    }
  />
);

export const ScanPermissionDeniedEmptyState: React.FC<{
  onSelectDifferentDirectory?: () => void;
  onRetry?: () => void;
}> = ({
  onSelectDifferentDirectory,
  onRetry
}) => (
  <EmptyState
    icon={
      <svg className="w-full h-full" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
      </svg>
    }
    title="Permission Denied"
    description="NodeVac doesn't have permission to access this directory. Please select a different directory or grant the necessary permissions."
    actions={
      <div className="flex flex-col sm:flex-row gap-3">
        {onSelectDifferentDirectory && (
          <Button
            variant="primary"
            onClick={onSelectDifferentDirectory}
            icon={
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-5l-2-2H5a2 2 0 00-2 2z" />
              </svg>
            }
          >
            Select Different Directory
          </Button>
        )}
        {onRetry && (
          <Button
            variant="secondary"
            onClick={onRetry}
            icon={
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
            }
          >
            Retry
          </Button>
        )}
      </div>
    }
  />
);