import React from 'react';
import { formatBytes } from '../utils/format';
import DeletionConfirmDialog from './DeletionConfirmDialog';
import { useDeletionConfirmation } from '../hooks/useDeletionConfirmation';
import { DeletionAction } from './types/deletion';

interface DeleteConfirmationProps {
  isOpen: boolean;
  selectedCount: number;
  totalSize: number;
  onConfirm: () => void;
  onCancel: () => void;
  hasRecentFiles?: boolean;
  // New props for enhanced functionality
  selectedPaths?: string[];
  enableEnhanced?: boolean;
}

const DeleteConfirmation: React.FC<DeleteConfirmationProps> = ({
  isOpen,
  selectedCount,
  totalSize,
  onConfirm,
  onCancel,
  hasRecentFiles = false,
  selectedPaths = [],
  enableEnhanced = false
}) => {
  // Use enhanced deletion confirmation if enabled and paths are provided
  const [confirmationState, confirmationActions] = useDeletionConfirmation(
    async (paths: string[], action: DeletionAction) => {
      onConfirm();
    }
  );

  // Open enhanced dialog when component opens
  React.useEffect(() => {
    if (isOpen && enableEnhanced && selectedPaths.length > 0) {
      confirmationActions.openDialog(selectedPaths);
    }
  }, [isOpen, enableEnhanced, selectedPaths, confirmationActions]);

  // If enhanced mode is enabled, render the new dialog
  if (enableEnhanced && selectedPaths.length > 0) {
    return confirmationState.isDialogOpen && confirmationState.summary ? (
      <DeletionConfirmDialog
        isOpen={confirmationState.isDialogOpen}
        summary={confirmationState.summary}
        preferences={confirmationState.preferences}
        onConfirm={confirmationActions.confirmDeletion}
        onCancel={() => {
          confirmationActions.closeDialog();
          onCancel();
        }}
        onPreferencesChange={confirmationActions.updatePreferences}
        enableBatchOperations={selectedCount > 5}
      />
    ) : null;
  }

  // Fallback to simple dialog for backward compatibility
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto">
      <div className="flex items-center justify-center min-h-screen px-4 pt-4 pb-20 text-center sm:block sm:p-0">
        <div 
          className="fixed inset-0 transition-opacity bg-gray-500 bg-opacity-75"
          onClick={onCancel}
        />

        <span className="hidden sm:inline-block sm:align-middle sm:h-screen">&#8203;</span>

        <div className="inline-block overflow-hidden text-left align-bottom transition-all transform bg-white rounded-lg shadow-xl sm:my-8 sm:align-middle sm:max-w-lg sm:w-full">
          <div className="px-4 pt-5 pb-4 bg-white sm:p-6 sm:pb-4">
            <div className="sm:flex sm:items-start">
              <div className="flex items-center justify-center flex-shrink-0 w-12 h-12 mx-auto bg-red-100 rounded-full sm:mx-0 sm:h-10 sm:w-10">
                <svg 
                  className="w-6 h-6 text-red-600" 
                  fill="none" 
                  stroke="currentColor" 
                  viewBox="0 0 24 24"
                >
                  <path 
                    strokeLinecap="round" 
                    strokeLinejoin="round" 
                    strokeWidth={2} 
                    d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" 
                  />
                </svg>
              </div>
              
              <div className="mt-3 text-center sm:mt-0 sm:ml-4 sm:text-left">
                <h3 className="text-lg font-medium leading-6 text-gray-900">
                  Move to Trash
                </h3>
                
                <div className="mt-2">
                  <p className="text-sm text-gray-500">
                    Are you sure you want to move {selectedCount} node_modules {selectedCount === 1 ? 'folder' : 'folders'} to the trash?
                  </p>
                  
                  <div className="mt-3 p-3 bg-gray-50 rounded-md">
                    <p className="text-lg font-semibold text-gray-900">
                      This will free {formatBytes(totalSize)}
                    </p>
                  </div>
                  
                  {hasRecentFiles && (
                    <div className="mt-3 p-3 bg-yellow-50 border border-yellow-200 rounded-md">
                      <div className="flex">
                        <svg 
                          className="w-5 h-5 text-yellow-400" 
                          fill="currentColor" 
                          viewBox="0 0 20 20"
                        >
                          <path 
                            fillRule="evenodd" 
                            d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" 
                            clipRule="evenodd" 
                          />
                        </svg>
                        <p className="ml-2 text-sm text-yellow-700">
                          Some folders were recently modified. Make sure you don't need them.
                        </p>
                      </div>
                    </div>
                  )}
                  
                  <p className="mt-3 text-xs text-gray-500">
                    Files will be moved to your system trash and can be restored if needed.
                  </p>
                </div>
              </div>
            </div>
          </div>
          
          <div className="px-4 py-3 bg-gray-50 sm:px-6 sm:flex sm:flex-row-reverse">
            <button
              type="button"
              onClick={onConfirm}
              className="inline-flex justify-center w-full px-4 py-2 text-base font-medium text-white bg-red-600 border border-transparent rounded-md shadow-sm hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500 sm:ml-3 sm:w-auto sm:text-sm"
            >
              Move to Trash
            </button>
            
            <button
              type="button"
              onClick={onCancel}
              className="inline-flex justify-center w-full px-4 py-2 mt-3 text-base font-medium text-gray-700 bg-white border border-gray-300 rounded-md shadow-sm hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 sm:mt-0 sm:ml-3 sm:w-auto sm:text-sm"
            >
              Cancel
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DeleteConfirmation;