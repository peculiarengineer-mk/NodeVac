import React, { useState, useEffect, useRef, useCallback } from 'react';
import { AlertTriangle, FolderX, HardDrive, X } from 'lucide-react';

interface DeletionItem {
  path: string;
  size: number;
  lastModified: Date;
  isRisky?: boolean;
  riskReason?: string;
}

interface DeletionConfirmationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (permanent: boolean) => void;
  items: DeletionItem[];
  isLoading?: boolean;
}

export const DeletionConfirmationModal: React.FC<DeletionConfirmationModalProps> = ({
  isOpen,
  onClose,
  onConfirm,
  items,
  isLoading = false,
}) => {
  const [deletionType, setDeletionType] = useState<'trash' | 'permanent'>('trash');
  const [acknowledgePermanent, setAcknowledgePermanent] = useState(false);
  const modalRef = useRef<HTMLDivElement>(null);

  const totalSize = items.reduce((sum, item) => sum + item.size, 0);
  const riskyItems = items.filter(item => item.isRisky);

  const formatSize = (bytes: number): string => {
    const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
    if (bytes === 0) return '0 B';
    const i = Math.floor(Math.log(bytes) / Math.log(1024));
    return Math.round(bytes / Math.pow(1024, i) * 100) / 100 + ' ' + sizes[i];
  };

  // Reset modal state whenever it opens or closes
  useEffect(() => {
    setDeletionType('trash');
    setAcknowledgePermanent(false);
  }, [isOpen]);

  const handleConfirm = useCallback(() => {
    if (isLoading) {
      return;
    }
    if (deletionType === 'permanent' && !acknowledgePermanent) {
      return;
    }
    onConfirm(deletionType === 'permanent');
  }, [isLoading, deletionType, acknowledgePermanent, onConfirm]);

  const handleClose = useCallback(() => {
    if (!isLoading) {
      onClose();
    }
  }, [isLoading, onClose]);

  // Keyboard navigation
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      switch (event.key) {
        case 'Escape':
          if (!isLoading) {
            onClose();
          }
          break;
        case 'Enter': {
          if (isLoading) {
            break;
          }
          const target = event.target as HTMLElement | null;
          const tag = target?.tagName;
          if (
            tag === 'BUTTON' ||
            tag === 'INPUT' ||
            tag === 'A' ||
            target?.closest('button, a')
          ) {
            break;
          }
          if (deletionType === 'permanent' && !acknowledgePermanent) {
            setAcknowledgePermanent(true);
          } else {
            handleConfirm();
          }
          break;
        }
        case 'Tab': {
          const container = modalRef.current;
          if (!container) break;
          const focusable = Array.from(
            container.querySelectorAll<HTMLElement>(
              'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
            )
          );
          if (focusable.length === 0) {
            event.preventDefault();
            break;
          }
          const first = focusable[0];
          const last = focusable[focusable.length - 1];
          if (event.shiftKey) {
            if (document.activeElement === first || !container.contains(document.activeElement)) {
              event.preventDefault();
              last.focus();
            }
          } else {
            if (document.activeElement === last || !container.contains(document.activeElement)) {
              event.preventDefault();
              first.focus();
            }
          }
          break;
        }
        case '1':
          if (!isLoading) {
            setDeletionType('trash');
          }
          break;
        case '2':
          if (!isLoading) {
            setDeletionType('permanent');
          }
          break;
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isLoading, deletionType, acknowledgePermanent, onClose, handleConfirm]);

  // Focus management
  useEffect(() => {
    if (isOpen) {
      // Focus the modal when it opens
      modalRef.current?.focus();
    }
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div 
      className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50"
      onClick={handleClose}
    >
      <div 
        ref={modalRef}
        className="bg-white dark:bg-gray-800 rounded-xl max-w-2xl w-full mx-4 max-h-[90vh] overflow-hidden shadow-2xl"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="deletion-modal-title"
        aria-describedby="deletion-modal-description"
        tabIndex={-1}
      >
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-gray-700">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-red-100 dark:bg-red-900/30 rounded-lg">
              <FolderX className="w-6 h-6 text-red-600 dark:text-red-400" />
            </div>
            <div>
              <h2 id="deletion-modal-title" className="text-xl font-semibold text-gray-900 dark:text-white">
                Confirm Deletion
              </h2>
              <p id="deletion-modal-description" className="text-sm text-gray-600 dark:text-gray-400">
                Review items before deletion
              </p>
            </div>
          </div>
          <button
            onClick={handleClose}
            disabled={isLoading}
            className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            aria-label="Close dialog"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Summary Stats */}
        <div className="p-6 bg-gray-50 dark:bg-gray-900/50">
          <div className="grid grid-cols-3 gap-6">
            <div className="flex items-center gap-3">
              <FolderX className="w-5 h-5 text-gray-500" />
              <div>
                <div className="text-2xl font-bold text-gray-900 dark:text-white">
                  {items.length}
                </div>
                <div className="text-xs text-gray-500 uppercase tracking-wide">
                  Folders
                </div>
              </div>
            </div>
            
            <div className="flex items-center gap-3">
              <HardDrive className="w-5 h-5 text-gray-500" />
              <div>
                <div className="text-2xl font-bold text-gray-900 dark:text-white">
                  {formatSize(totalSize)}
                </div>
                <div className="text-xs text-gray-500 uppercase tracking-wide">
                  Total Size
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <AlertTriangle className="w-5 h-5 text-yellow-500" />
              <div>
                <div className="text-2xl font-bold text-yellow-600 dark:text-yellow-400">
                  {riskyItems.length}
                </div>
                <div className="text-xs text-gray-500 uppercase tracking-wide">
                  Risky Items
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Risky Items Warning */}
        {riskyItems.length > 0 && (
          <div className="p-4 mx-6 bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg">
            <div className="flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-yellow-600 dark:text-yellow-400 flex-shrink-0 mt-0.5" />
              <div>
                <h3 className="font-medium text-yellow-800 dark:text-yellow-200">
                  Warning: Risky Deletions Detected
                </h3>
                <p className="text-sm text-yellow-700 dark:text-yellow-300 mt-1">
                  {riskyItems.length} item{riskyItems.length > 1 ? 's' : ''} may contain important files:
                </p>
                <ul className="text-sm text-yellow-700 dark:text-yellow-300 mt-2 space-y-1">
                  {riskyItems.slice(0, 3).map((item, index) => (
                    <li key={index} className="flex items-center gap-2">
                      <span className="w-1 h-1 bg-yellow-600 rounded-full"></span>
                      <code className="text-xs bg-yellow-100 dark:bg-yellow-900/40 px-1 py-0.5 rounded">
                        {item.path.split('/').pop()}
                      </code>
                      {item.riskReason && (
                        <span className="text-xs">- {item.riskReason}</span>
                      )}
                    </li>
                  ))}
                  {riskyItems.length > 3 && (
                    <li className="text-xs italic">
                      ...and {riskyItems.length - 3} more
                    </li>
                  )}
                </ul>
              </div>
            </div>
          </div>
        )}

        {/* Deletion Options */}
        <div className="p-6 space-y-4">
          <h3 className="font-medium text-gray-900 dark:text-white mb-4">
            How would you like to delete these items?
          </h3>

          <div className="space-y-3">
            <label className="flex items-start gap-3 p-4 border border-gray-200 dark:border-gray-700 rounded-lg cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors">
              <input
                type="radio"
                name="deletionType"
                value="trash"
                checked={deletionType === 'trash'}
                onChange={(e) => setDeletionType(e.target.value as 'trash')}
                className="mt-1"
              />
              <div className="flex-1">
                <div className="font-medium text-gray-900 dark:text-white">
                  Move to Trash (Recommended)
                </div>
                <div className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                  Items can be recovered from your system trash for a limited time
                </div>
                <div className="text-xs text-green-600 dark:text-green-400 mt-2 flex items-center gap-1">
                  <span className="w-1 h-1 bg-green-600 dark:bg-green-400 rounded-full"></span>
                  Safest option - allows recovery
                </div>
              </div>
            </label>

            <label className="flex items-start gap-3 p-4 border border-red-200 dark:border-red-800 rounded-lg cursor-pointer hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors">
              <input
                type="radio"
                name="deletionType"
                value="permanent"
                checked={deletionType === 'permanent'}
                onChange={(e) => setDeletionType(e.target.value as 'permanent')}
                className="mt-1"
              />
              <div className="flex-1">
                <div className="font-medium text-red-700 dark:text-red-400">
                  Delete Permanently
                </div>
                <div className="text-sm text-red-600 dark:text-red-500 mt-1">
                  Items will be permanently removed and cannot be recovered
                </div>
                <div className="text-xs text-red-600 dark:text-red-400 mt-2 flex items-center gap-1">
                  <AlertTriangle className="w-3 h-3" />
                  Irreversible action
                </div>
              </div>
            </label>
          </div>

          {/* Permanent deletion acknowledgment */}
          {deletionType === 'permanent' && (
            <div className="p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
              <label className="flex items-start gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={acknowledgePermanent}
                  onChange={(e) => setAcknowledgePermanent(e.target.checked)}
                  className="mt-1"
                  required
                />
                <div className="text-sm text-red-700 dark:text-red-300">
                  <strong>I understand that this action cannot be undone.</strong>
                  <br />
                  I confirm that I want to permanently delete {items.length} folder{items.length > 1 ? 's' : ''} 
                  totaling {formatSize(totalSize)}.
                </div>
              </label>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between p-6 bg-gray-50 dark:bg-gray-900/50 border-t border-gray-200 dark:border-gray-700">
          <div className="text-sm text-gray-500">
            Press <kbd className="px-1.5 py-0.5 bg-gray-200 dark:bg-gray-700 rounded text-xs">Esc</kbd> to cancel
          </div>
          
          <div className="flex items-center gap-3">
            <button
              onClick={handleClose}
              className="px-4 py-2 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
              disabled={isLoading}
            >
              Cancel
            </button>
            <button
              onClick={handleConfirm}
              disabled={isLoading || (deletionType === 'permanent' && !acknowledgePermanent)}
              className={`
                px-6 py-2 rounded-lg font-medium transition-colors flex items-center gap-2
                ${deletionType === 'permanent'
                  ? 'bg-red-600 hover:bg-red-700 text-white disabled:bg-red-400'
                  : 'bg-blue-600 hover:bg-blue-700 text-white disabled:bg-blue-400'
                }
                disabled:opacity-50 disabled:cursor-not-allowed
              `}
            >
              {isLoading ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  Processing...
                </>
              ) : (
                <>
                  {deletionType === 'permanent' ? 'Delete Permanently' : 'Move to Trash'}
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};