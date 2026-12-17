import React from 'react';
import { Card } from '../../../components/Card';
import { 
  DocumentIcon, 
  FolderIcon, 
  XMarkIcon,
  CheckIcon 
} from '@heroicons/react/24/outline';
import { formatBytes } from '../../../utils/format';

interface QueueItem {
  path: string;
  type: 'file' | 'directory';
  size: number;
  addedAt: Date;
  priority: 'low' | 'normal' | 'high';
}

interface DeletionQueueProps {
  items: QueueItem[];
  selectedItems: Set<string>;
  onSelectionChange: (items: Set<string>) => void;
  onRemoveItem: (path: string) => void;
}

export const DeletionQueue: React.FC<DeletionQueueProps> = ({
  items,
  selectedItems,
  onSelectionChange,
  onRemoveItem
}) => {
  const toggleSelection = (path: string) => {
    const newSelection = new Set(selectedItems);
    if (newSelection.has(path)) {
      newSelection.delete(path);
    } else {
      newSelection.add(path);
    }
    onSelectionChange(newSelection);
  };

  const toggleAll = () => {
    if (selectedItems.size === items.length) {
      onSelectionChange(new Set());
    } else {
      onSelectionChange(new Set(items.map(item => item.path)));
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'high': return 'text-red-500';
      case 'normal': return 'text-yellow-500';
      case 'low': return 'text-green-500';
      default: return 'text-gray-500';
    }
  };

  if (items.length === 0) {
    return (
      <Card className="text-center py-12">
        <DocumentIcon className="w-12 h-12 mx-auto text-gray-400 mb-4" />
        <p className="text-gray-500 dark:text-gray-400">
          No items in deletion queue
        </p>
        <p className="text-sm text-gray-400 dark:text-gray-500 mt-2">
          Add files or directories to delete them safely
        </p>
      </Card>
    );
  }

  return (
    <div className="deletion-queue">
      <div className="queue-header">
        <div className="flex items-center gap-4">
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={selectedItems.size === items.length && items.length > 0}
              onChange={toggleAll}
              className="checkbox"
            />
            <span className="text-sm font-medium">
              Select All ({items.length} items)
            </span>
          </label>
          
          <span className="text-sm text-gray-500">
            Total: {formatBytes(items.reduce((sum, item) => sum + item.size, 0))}
          </span>
        </div>
      </div>

      <div className="queue-list">
        {items.map((item) => (
          <div 
            key={item.path}
            className={`queue-item ${selectedItems.has(item.path) ? 'selected' : ''}`}
          >
            <label className="queue-item-content">
              <input
                type="checkbox"
                checked={selectedItems.has(item.path)}
                onChange={() => toggleSelection(item.path)}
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
                <div className="item-path">{item.path}</div>
                <div className="item-meta">
                  <span className="meta-item">
                    {formatBytes(item.size)}
                  </span>
                  <span className="meta-separator">•</span>
                  <span className={`meta-item ${getPriorityColor(item.priority)}`}>
                    {item.priority} priority
                  </span>
                  <span className="meta-separator">•</span>
                  <span className="meta-item">
                    Added {new Date(item.addedAt).toLocaleTimeString()}
                  </span>
                </div>
              </div>

              <button
                className="remove-button"
                onClick={(e) => {
                  e.preventDefault();
                  onRemoveItem(item.path);
                }}
              >
                <XMarkIcon className="w-4 h-4" />
              </button>
            </label>
          </div>
        ))}
      </div>
    </div>
  );
};