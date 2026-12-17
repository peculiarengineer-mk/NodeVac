import React, { useState } from 'react';
import { Card } from '../../../components/Card';
import { Button } from '../../../components/Button';
import { Alert } from '../../../components/Alert';
import { 
  ArchiveBoxArrowDownIcon, 
  DocumentIcon,
  FolderIcon,
  MagnifyingGlassIcon,
  ArrowPathIcon
} from '@heroicons/react/24/outline';
import { formatBytes } from '../../../utils/format';

interface RecoverableItem {
  path: string;
  originalPath: string;
  type: 'file' | 'directory';
  size: number;
  deletedAt: Date;
  backupLocation: string;
  isRecoverable: boolean;
}

interface RecoveryPanelProps {
  recoveryInfo: {
    available: RecoverableItem[];
    totalSize: number;
    oldestBackup: Date | null;
  };
  onRecover: (paths: string[]) => Promise<void>;
}

export const RecoveryPanel: React.FC<RecoveryPanelProps> = ({
  recoveryInfo,
  onRecover
}) => {
  const [selectedItems, setSelectedItems] = useState<Set<string>>(new Set());
  const [searchTerm, setSearchTerm] = useState('');
  const [isRecovering, setIsRecovering] = useState(false);
  const [recoveryStatus, setRecoveryStatus] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  const filteredItems = recoveryInfo.available.filter(item =>
    item.originalPath.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleRecover = async () => {
    if (selectedItems.size === 0) return;

    setIsRecovering(true);
    setRecoveryStatus(null);

    try {
      await onRecover(Array.from(selectedItems));
      setRecoveryStatus({
        type: 'success',
        message: `Successfully recovered ${selectedItems.size} items`
      });
      setSelectedItems(new Set());
    } catch (error) {
      setRecoveryStatus({
        type: 'error',
        message: `Recovery failed: ${error.message}`
      });
    } finally {
      setIsRecovering(false);
    }
  };

  const toggleSelection = (path: string) => {
    const newSelection = new Set(selectedItems);
    if (newSelection.has(path)) {
      newSelection.delete(path);
    } else {
      newSelection.add(path);
    }
    setSelectedItems(newSelection);
  };

  return (
    <div className="recovery-panel">
      <Card className="mb-4">
        <div className="recovery-stats">
          <div className="stat-item">
            <ArchiveBoxArrowDownIcon className="w-8 h-8 text-blue-500 mb-2" />
            <div className="stat-value">{recoveryInfo.available.length}</div>
            <div className="stat-label">Recoverable Items</div>
          </div>
          <div className="stat-item">
            <DocumentIcon className="w-8 h-8 text-green-500 mb-2" />
            <div className="stat-value">{formatBytes(recoveryInfo.totalSize)}</div>
            <div className="stat-label">Total Size</div>
          </div>
          <div className="stat-item">
            <ArrowPathIcon className="w-8 h-8 text-purple-500 mb-2" />
            <div className="stat-value">
              {recoveryInfo.oldestBackup 
                ? new Date(recoveryInfo.oldestBackup).toLocaleDateString()
                : 'N/A'}
            </div>
            <div className="stat-label">Oldest Backup</div>
          </div>
        </div>
      </Card>

      {recoveryStatus && (
        <Alert 
          type={recoveryStatus.type} 
          className="mb-4"
          onClose={() => setRecoveryStatus(null)}
        >
          {recoveryStatus.message}
        </Alert>
      )}

      <Card>
        <div className="recovery-header">
          <div className="search-box">
            <MagnifyingGlassIcon className="w-5 h-5 text-gray-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search recoverable items..."
              className="search-input"
            />
          </div>

          <Button
            onClick={handleRecover}
            disabled={selectedItems.size === 0 || isRecovering}
            variant="primary"
          >
            {isRecovering ? (
              <>
                <ArrowPathIcon className="w-4 h-4 mr-2 animate-spin" />
                Recovering...
              </>
            ) : (
              <>
                <ArchiveBoxArrowDownIcon className="w-4 h-4 mr-2" />
                Recover Selected ({selectedItems.size})
              </>
            )}
          </Button>
        </div>

        {filteredItems.length === 0 ? (
          <div className="empty-state">
            <ArchiveBoxArrowDownIcon className="w-12 h-12 text-gray-400 mb-4" />
            <p className="text-gray-500 dark:text-gray-400">
              {searchTerm 
                ? 'No items match your search'
                : 'No recoverable items available'}
            </p>
          </div>
        ) : (
          <div className="recovery-list">
            {filteredItems.map((item) => (
              <div 
                key={item.path}
                className={`recovery-item ${!item.isRecoverable ? 'disabled' : ''}`}
              >
                <label className="recovery-item-content">
                  <input
                    type="checkbox"
                    checked={selectedItems.has(item.path)}
                    onChange={() => toggleSelection(item.path)}
                    disabled={!item.isRecoverable}
                    className="checkbox"
                  />
                  
                  <div className="item-icon">
                    {item.type === 'directory' ? (
                      <FolderIcon className="w-5 h-5" />
                    ) : (
                      <DocumentIcon className="w-5 h-5" />
                    )}
                  </div>

                  <div className="item-details">
                    <div className="item-path">{item.originalPath}</div>
                    <div className="item-meta">
                      <span className="meta-item">
                        {formatBytes(item.size)}
                      </span>
                      <span className="meta-separator">•</span>
                      <span className="meta-item">
                        Deleted {new Date(item.deletedAt).toLocaleString()}
                      </span>
                      {!item.isRecoverable && (
                        <>
                          <span className="meta-separator">•</span>
                          <span className="meta-item text-red-500">
                            Not recoverable
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                </label>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
};