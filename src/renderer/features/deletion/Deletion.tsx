import React, { useState, useEffect } from 'react';
import { Card } from '../../components/Card';
import { Button } from '../../components/Button';
import { Alert } from '../../components/Alert';
import { DeletionQueue } from './components/DeletionQueue';
import { SafetySettings } from './components/SafetySettings';
import { RecoveryPanel } from './components/RecoveryPanel';
import { DeletionHistory } from './components/DeletionHistory';
import { BatchOperations } from './components/BatchOperations';
import { 
  EmptyDeletionQueueState, 
  EmptyDeletionHistoryState, 
  NoRecoverableItemsState,
  DeletionInProgressState 
} from './components/DeletionEmptyStates';
import { LoadingOverlay } from '../../components/LoadingOverlay';
import { ListSkeleton } from '../../components/TableSkeleton';
import { useDeletionStore } from './stores/deletionStore';
import { useDeletion } from './hooks/useDeletion';
import { 
  TrashIcon, 
  ShieldCheckIcon, 
  ArchiveBoxArrowDownIcon,
  ClockIcon,
  ExclamationTriangleIcon 
} from '@heroicons/react/24/outline';

export const Deletion: React.FC = () => {
  const {
    queue,
    safetySettings,
    history,
    isDeleting,
    recoveryInfo,
    setQueueItems,
    updateSafetySettings,
    clearQueue
  } = useDeletionStore();

  const {
    processDeletion,
    recoverFiles,
    validateDeletion,
    cancelDeletion
  } = useDeletion();

  const [activeTab, setActiveTab] = useState<'queue' | 'safety' | 'recovery' | 'history'>('queue');
  const [selectedItems, setSelectedItems] = useState<Set<string>>(new Set());
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);

  const handleDelete = async () => {
    if (selectedItems.size === 0) return;
    
    const validation = await validateDeletion(Array.from(selectedItems));
    if (validation.hasWarnings) {
      setShowConfirmDialog(true);
    } else {
      await processDeletion(Array.from(selectedItems));
      setSelectedItems(new Set());
    }
  };

  const handleBatchDelete = async () => {
    if (queue.length === 0) return;
    
    const validation = await validateDeletion(queue.map(item => item.path));
    if (validation.hasWarnings) {
      setShowConfirmDialog(true);
    } else {
      await processDeletion(queue.map(item => item.path));
      clearQueue();
    }
  };

  const getTabIcon = (tab: string) => {
    switch (tab) {
      case 'queue': return <TrashIcon className="w-5 h-5" />;
      case 'safety': return <ShieldCheckIcon className="w-5 h-5" />;
      case 'recovery': return <ArchiveBoxArrowDownIcon className="w-5 h-5" />;
      case 'history': return <ClockIcon className="w-5 h-5" />;
      default: return null;
    }
  };

  return (
    <div className="deletion-container">
      <div className="deletion-header">
        <h1 className="text-2xl font-bold">Deletion Manager</h1>
        <p className="text-sm text-gray-500 dark:text-gray-400">
          Safely manage file and directory deletions with recovery options
        </p>
      </div>

      {isDeleting && (
        <Alert type="info" className="mb-4">
          <div className="flex items-center justify-between">
            <span>Processing deletion operations...</span>
            <Button size="sm" variant="secondary" onClick={cancelDeletion}>
              Cancel
            </Button>
          </div>
        </Alert>
      )}

      <div className="deletion-tabs">
        <div className="tab-list">
          {['queue', 'safety', 'recovery', 'history'].map((tab) => (
            <button
              key={tab}
              className={`tab-button ${activeTab === tab ? 'active' : ''}`}
              onClick={() => setActiveTab(tab as any)}
            >
              {getTabIcon(tab)}
              <span className="capitalize">{tab}</span>
              {tab === 'queue' && queue.length > 0 && (
                <span className="tab-badge">{queue.length}</span>
              )}
            </button>
          ))}
        </div>

        <div className="tab-content">
          {activeTab === 'queue' && (
            <div className="queue-panel">
              {queue.length > 0 ? (
                <>
                  <div className="queue-actions">
                    <Button
                      variant="danger"
                      onClick={handleBatchDelete}
                      disabled={queue.length === 0 || isDeleting}
                      loading={isDeleting}
                      loadingText="Deleting..."
                    >
                      <TrashIcon className="w-4 h-4 mr-2" />
                      Delete All ({queue.length})
                    </Button>
                    <Button
                      variant="secondary"
                      onClick={clearQueue}
                      disabled={queue.length === 0 || isDeleting}
                    >
                      Clear Queue
                    </Button>
                  </div>
                  
                  {isDeleting ? (
                    <div className="mt-6">
                      <ListSkeleton 
                        items={Math.min(queue.length, 5)} 
                        showActions={true}
                        variant="detailed"
                      />
                    </div>
                  ) : (
                    <DeletionQueue
                      items={queue}
                      selectedItems={selectedItems}
                      onSelectionChange={setSelectedItems}
                      onRemoveItem={(path) => {
                        setQueueItems(queue.filter(item => item.path !== path));
                      }}
                    />
                  )}

                  {selectedItems.size > 0 && !isDeleting && (
                    <BatchOperations
                      selectedCount={selectedItems.size}
                      onDelete={handleDelete}
                      onClear={() => setSelectedItems(new Set())}
                    />
                  )}
                </>
              ) : (
                <EmptyDeletionQueueState 
                  onGoToScanner={() => {/* Navigate to scanner */}}
                  onAddItems={() => {/* Open file dialog */}}
                />
              )}
            </div>
          )}

          {activeTab === 'safety' && (
            <SafetySettings
              settings={safetySettings}
              onUpdate={updateSafetySettings}
            />
          )}

          {activeTab === 'recovery' && (
            <RecoveryPanel
              recoveryInfo={recoveryInfo}
              onRecover={recoverFiles}
            />
          )}

          {activeTab === 'history' && (
            <>
              {history.length > 0 ? (
                <DeletionHistory
                  history={history}
                  onRestore={(item) => recoverFiles([item.path])}
                />
              ) : (
                <EmptyDeletionHistoryState 
                  onGoToScanner={() => {/* Navigate to scanner */}}
                />
              )}
            </>
          )}
        </div>
      </div>

      {showConfirmDialog && (
        <div className="confirm-dialog">
          <Card className="confirm-dialog-content">
            <div className="flex items-start mb-4">
              <ExclamationTriangleIcon className="w-6 h-6 text-yellow-500 mr-3" />
              <div>
                <h3 className="font-semibold">Confirm Deletion</h3>
                <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                  This operation will permanently delete the selected items.
                  Some items may be system files or in use.
                </p>
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <Button
                variant="secondary"
                onClick={() => setShowConfirmDialog(false)}
              >
                Cancel
              </Button>
              <Button
                variant="danger"
                onClick={async () => {
                  await processDeletion(Array.from(selectedItems));
                  setSelectedItems(new Set());
                  setShowConfirmDialog(false);
                }}
              >
                Delete Anyway
              </Button>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
};