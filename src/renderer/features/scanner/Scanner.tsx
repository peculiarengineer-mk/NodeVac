import React, { useState, useEffect } from 'react';
import { Play, Trash2, FolderOpen, CheckCircle, Loader2 } from 'lucide-react';
import { DeletionConfirmationModal } from '../../components/DeletionConfirmationModal';
import { useToast } from '../../components/Toast/ToastContext';
import { SkeletonLoader, SkeletonText } from '../../components/SkeletonLoader';
import { useKeyboardNavigation, useAnnouncements } from '../../hooks/useKeyboardNavigation';

interface ScanResult {
  path: string;
  size: number;
  lastModified: Date;
}

export const Scanner: React.FC = () => {
  const [isScanning, setIsScanning] = useState(false);
  const [scanResults, setScanResults] = useState<ScanResult[]>([]);
  const [selectedPaths, setSelectedPaths] = useState<Set<string>>(new Set());
  const [scanPath, setScanPath] = useState('');
  const [hasScanned, setHasScanned] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const { success, error } = useToast();
  const { announce } = useAnnouncements();
  
  // Keyboard shortcuts for scanner
  useKeyboardNavigation([
    {
      key: 'Enter',
      ctrlKey: true,
      action: () => {
        if (!isScanning && scanPath) {
          handleScan();
        }
      },
      description: 'Start scan (Ctrl+Enter)',
    },
    {
      key: 'a',
      ctrlKey: true,
      action: () => {
        if (scanResults.length > 0) {
          selectAll();
        }
      },
      description: 'Select all results (Ctrl+A)',
    },
    {
      key: 'Delete',
      action: () => {
        if (selectedPaths.size > 0 && !isDeleting && !showDeleteModal) {
          handleDeleteClick();
        }
      },
      description: 'Delete selected folders (Delete)',
    },
  ]);

  const formatSize = (bytes: number): string => {
    const sizes = ['B', 'KB', 'MB', 'GB'];
    if (bytes === 0) return '0 B';
    const i = Math.floor(Math.log(bytes) / Math.log(1024));
    return Math.round(bytes / Math.pow(1024, i) * 100) / 100 + ' ' + sizes[i];
  };

  const handleSelectDirectory = async () => {
    const result = await window.electronAPI.selectDirectory();
    const selectedPath =
      typeof result === 'string'
        ? result
        : result && typeof result === 'object' && (result as { success?: boolean; data?: string }).success && (result as { data?: string }).data
          ? (result as { data: string }).data
          : null;
    if (selectedPath) {
      setScanPath(selectedPath);
      setHasScanned(false);
    }
  };

  const handleScan = async () => {
    if (!scanPath) {
      handleSelectDirectory();
      return;
    }

    setIsScanning(true);
    setScanResults([]);
    setSelectedPaths(new Set());
    announce('Starting scan', 'polite');

    try {
      const results = await window.electronAPI.scanForNodeModules(scanPath);
      setScanResults(results);
      setHasScanned(true);
      announce(
        `Scan completed. Found ${results.length} node_modules folder${results.length !== 1 ? 's' : ''}`,
        'polite'
      );
    } catch (err) {
      console.error('Scan failed:', err);
      announce('Scan failed. Please try again.', 'assertive');
      error('Please try again or select a different directory', { title: 'Scan failed' });
    } finally {
      setIsScanning(false);
    }
  };

  const handleDeleteClick = () => {
    if (selectedPaths.size === 0 || isDeleting) return;
    setShowDeleteModal(true);
  };

  const handleDeleteConfirm = async (permanent: boolean) => {
    setIsDeleting(true);

    try {
      const results: Array<{ path: string; success: boolean; error?: string }> =
        await (window.electronAPI as any).deleteNodeModules(Array.from(selectedPaths), permanent);

      const deletedPaths = new Set(results.filter(r => r.success).map(r => r.path));
      const successCount = deletedPaths.size;
      const failureCount = results.length - successCount;

      if (successCount > 0) {
        const successMessage = `Successfully ${permanent ? 'deleted' : 'moved to trash'} ${successCount} folder${successCount > 1 ? 's' : ''}`;
        if (failureCount > 0) {
          success(
            `${failureCount} folder${failureCount > 1 ? 's' : ''} could not be deleted`,
            { title: successMessage }
          );
        } else {
          success(successMessage);
        }

        setScanResults(prev => prev.filter(r => !deletedPaths.has(r.path)));
        setSelectedPaths(prev => {
          const next = new Set(prev);
          deletedPaths.forEach(p => next.delete(p));
          return next;
        });
      }

      if (failureCount > 0 && successCount === 0) {
        error(
          `Could not delete ${failureCount} folder${failureCount > 1 ? 's' : ''}`,
          { title: 'Deletion failed' }
        );
      }
    } catch (err) {
      console.error('Delete failed:', err);
      error('An unexpected error occurred', { title: 'Deletion failed' });
    } finally {
      setIsDeleting(false);
      setShowDeleteModal(false);
    }
  };

  const toggleSelection = (path: string) => {
    setSelectedPaths(prev => {
      const newSet = new Set(prev);
      if (newSet.has(path)) {
        newSet.delete(path);
      } else {
        newSet.add(path);
      }
      return newSet;
    });
  };

  const selectAll = () => {
    setSelectedPaths(new Set(scanResults.map(r => r.path)));
  };

  const clearSelection = () => {
    setSelectedPaths(new Set());
  };

  const totalSize = scanResults.reduce((sum, r) => sum + r.size, 0);
  const selectedSize = scanResults
    .filter(r => selectedPaths.has(r.path))
    .reduce((sum, r) => sum + r.size, 0);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm p-6">
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
          Node Modules Scanner
        </h2>
        <p className="text-gray-600 dark:text-gray-400">
          Find and remove unnecessary node_modules folders to free up disk space
        </p>
      </div>

      {/* Scan Controls */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm p-6">
        <div className="flex items-center gap-4">
          <div className="flex-1">
            <input
              type="text"
              value={scanPath}
              onChange={(e) => {
                setScanPath(e.target.value);
                setHasScanned(false);
              }}
              placeholder="Select a directory to scan..."
              className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              readOnly
              aria-label="Selected directory path"
              data-search-input
            />
          </div>
          <button
            onClick={handleSelectDirectory}
            disabled={isScanning}
            className="px-4 py-2 bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            aria-label="Select directory"
            title="Select directory to scan"
          >
            <FolderOpen className="w-5 h-5" />
          </button>
          <button
            onClick={handleScan}
            disabled={isScanning}
            className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center gap-2"
            aria-label={isScanning ? 'Scanning in progress' : 'Start scan'}
            title={scanPath ? `Scan ${scanPath}` : 'Select a directory first'}
          >
            {isScanning ? (
              <Loader2 className="w-5 h-5 animate-spin" aria-hidden="true" />
            ) : (
              <Play className="w-5 h-5" aria-hidden="true" />
            )}
            {isScanning ? 'Scanning...' : 'Scan'}
          </button>
        </div>
        
        {/* Progress indicator */}
        {isScanning && (
          <div className="mt-4">
            <div className="flex items-center justify-between text-sm text-gray-600 dark:text-gray-400 mb-2">
              <span>Scanning for node_modules directories...</span>
              <span>Please wait</span>
            </div>
            <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
              <div className="bg-blue-600 h-2 rounded-full animate-pulse" style={{ width: '100%' }}></div>
            </div>
          </div>
        )}
      </div>

      {/* Loading State */}
      {isScanning && (
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm p-6">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <SkeletonText width="120px" height="16px" />
              <SkeletonText width="80px" height="16px" />
            </div>
            
            {/* Skeleton results */}
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="flex items-center gap-3 p-3 border border-gray-200 dark:border-gray-700 rounded-lg">
                <SkeletonLoader width="20px" height="20px" variant="rounded" />
                <div className="flex-1">
                  <SkeletonText width={`${Math.random() * 40 + 60}%`} height="14px" className="mb-1" />
                  <SkeletonText width="120px" height="12px" />
                </div>
                <SkeletonText width="60px" height="14px" />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Results */}
      {!isScanning && scanResults.length > 0 && (
        <>
          {/* Stats Bar */}
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-6">
                <div>
                  <span className="text-sm text-gray-500 dark:text-gray-400">Found:</span>
                  <span className="ml-2 font-semibold text-gray-900 dark:text-white">
                    {scanResults.length} folders
                  </span>
                </div>
                <div>
                  <span className="text-sm text-gray-500 dark:text-gray-400">Total Size:</span>
                  <span className="ml-2 font-semibold text-gray-900 dark:text-white">
                    {formatSize(totalSize)}
                  </span>
                </div>
                {selectedPaths.size > 0 && (
                  <div>
                    <span className="text-sm text-gray-500 dark:text-gray-400">Selected:</span>
                    <span className="ml-2 font-semibold text-blue-600 dark:text-blue-400">
                      {selectedPaths.size} ({formatSize(selectedSize)})
                    </span>
                  </div>
                )}
              </div>
              
              <div className="flex items-center gap-2">
                {selectedPaths.size > 0 && selectedPaths.size < scanResults.length && (
                  <button
                    onClick={selectAll}
                    className="px-3 py-1 text-sm bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded hover:bg-gray-200 dark:hover:bg-gray-600"
                  >
                    Select All
                  </button>
                )}
                {selectedPaths.size > 0 && (
                  <>
                    <button
                      onClick={clearSelection}
                      className="px-3 py-1 text-sm bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded hover:bg-gray-200 dark:hover:bg-gray-600"
                    >
                      Clear Selection
                    </button>
                    <button
                      onClick={handleDeleteClick}
                      disabled={isDeleting}
                      className="px-4 py-1 text-sm bg-red-600 text-white rounded hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                    >
                      {isDeleting ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Trash2 className="w-4 h-4" />
                      )}
                      {isDeleting ? 'Deleting...' : 'Delete Selected'}
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Results List */}
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm overflow-hidden">
            <div className="divide-y divide-gray-200 dark:divide-gray-700">
              {scanResults.map((result) => (
                <div
                  key={result.path}
                  className={`p-4 hover:bg-gray-50 dark:hover:bg-gray-700 cursor-pointer transition-colors ${
                    selectedPaths.has(result.path) ? 'bg-blue-50 dark:bg-blue-900/30' : ''
                  }`}
                  onClick={() => toggleSelection(result.path)}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className={`w-5 h-5 rounded border-2 flex items-center justify-center ${
                        selectedPaths.has(result.path)
                          ? 'bg-blue-600 border-blue-600'
                          : 'border-gray-300 dark:border-gray-600'
                      }`}>
                        {selectedPaths.has(result.path) && (
                          <CheckCircle className="w-4 h-4 text-white" />
                        )}
                      </div>
                      <div>
                        <p className="text-sm font-medium text-gray-900 dark:text-white">
                          {result.path}
                        </p>
                        <p className="text-xs text-gray-500 dark:text-gray-400">
                          Last modified: {new Date(result.lastModified).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-semibold text-gray-900 dark:text-white">
                        {formatSize(result.size)}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </>
      )}

      {/* Empty State */}
      {!isScanning && scanResults.length === 0 && (
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm p-12 text-center">
          <FolderOpen className="w-16 h-16 mx-auto text-gray-400 mb-4" />
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
            {hasScanned ? 'No node_modules found' : 'No scans yet'}
          </h3>
          <p className="text-gray-600 dark:text-gray-400 mb-6">
            {hasScanned
              ? 'Great! This directory doesn\'t contain any node_modules folders.'
              : scanPath
                ? 'Click Scan to search for node_modules folders in the selected directory.'
                : 'Select a directory and click scan to find node_modules folders'
            }
          </p>
          {!hasScanned && (
            <button
              onClick={handleScan}
              className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors inline-flex items-center gap-2"
            >
              <Play className="w-5 h-5" />
              Start Scanning
            </button>
          )}
        </div>
      )}
      
      {/* Deletion Confirmation Modal */}
      <DeletionConfirmationModal
        isOpen={showDeleteModal}
        onClose={() => {
          if (!isDeleting) {
            setShowDeleteModal(false);
          }
        }}
        onConfirm={handleDeleteConfirm}
        items={scanResults
          .filter(r => selectedPaths.has(r.path))
          .map(r => ({
            path: r.path,
            size: r.size,
            lastModified: new Date(r.lastModified),
            isRisky: r.path.includes('node_modules') && r.path.split('/').length < 4, // Shallow node_modules might be risky
            riskReason: r.path.includes('node_modules') && r.path.split('/').length < 4 ? 'Top-level node_modules' : undefined
          }))
        }
        isLoading={isDeleting}
      />
    </div>
  );
};