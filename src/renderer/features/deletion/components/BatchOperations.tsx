import React from 'react';
import { Card } from '../../../components/Card';
import { Button } from '../../../components/Button';
import { 
  TrashIcon, 
  ArrowPathIcon,
  ExclamationTriangleIcon,
  CheckCircleIcon
} from '@heroicons/react/24/outline';

interface BatchOperationsProps {
  selectedCount: number;
  onDelete: () => void;
  onClear: () => void;
}

export const BatchOperations: React.FC<BatchOperationsProps> = ({
  selectedCount,
  onDelete,
  onClear
}) => {
  return (
    <Card className="batch-operations">
      <div className="batch-header">
        <div className="batch-info">
          <CheckCircleIcon className="w-5 h-5 text-blue-500" />
          <span className="font-medium">
            {selectedCount} {selectedCount === 1 ? 'item' : 'items'} selected
          </span>
        </div>

        <div className="batch-actions">
          <Button
            variant="secondary"
            size="sm"
            onClick={onClear}
          >
            Clear Selection
          </Button>
          
          <Button
            variant="danger"
            size="sm"
            onClick={onDelete}
          >
            <TrashIcon className="w-4 h-4 mr-1" />
            Delete Selected
          </Button>
        </div>
      </div>

      <div className="batch-warning">
        <ExclamationTriangleIcon className="w-4 h-4 text-yellow-500" />
        <span className="text-sm text-gray-600 dark:text-gray-400">
          This action cannot be undone. Files will be permanently deleted.
        </span>
      </div>
    </Card>
  );
};