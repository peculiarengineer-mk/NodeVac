import React, { useState } from 'react';
import { 
  PlayIcon, 
  PauseIcon, 
  XMarkIcon, 
  ChevronUpIcon, 
  ChevronDownIcon,
  ClockIcon
} from '@heroicons/react/24/outline';

export interface ProgressOperation {
  id: string;
  title: string;
  description: string;
  progress: number; // 0-100
  status: 'running' | 'paused' | 'completed' | 'error';
  canPause?: boolean;
  canCancel?: boolean;
  estimatedTime?: string;
  elapsedTime?: string;
}

interface ProgressAreaProps {
  operations: ProgressOperation[];
  onPauseOperation?: (id: string) => void;
  onResumeOperation?: (id: string) => void;
  onCancelOperation?: (id: string) => void;
  onMinimize?: () => void;
}

export const ProgressArea: React.FC<ProgressAreaProps> = ({
  operations,
  onPauseOperation,
  onResumeOperation,
  onCancelOperation,
  onMinimize
}) => {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [minimizedOperations, setMinimizedOperations] = useState<Set<string>>(new Set());

  const activeOperations = operations.filter(op => 
    op.status === 'running' || op.status === 'paused'
  );

  if (activeOperations.length === 0) {
    return null;
  }

  const toggleCollapse = () => {
    setIsCollapsed(!isCollapsed);
  };

  const toggleMinimizeOperation = (operationId: string) => {
    const newMinimized = new Set(minimizedOperations);
    if (newMinimized.has(operationId)) {
      newMinimized.delete(operationId);
    } else {
      newMinimized.add(operationId);
    }
    setMinimizedOperations(newMinimized);
  };

  const getStatusColor = (status: ProgressOperation['status']) => {
    switch (status) {
      case 'running':
        return 'var(--color-primary)';
      case 'paused':
        return 'var(--color-warning)';
      case 'completed':
        return 'var(--color-success)';
      case 'error':
        return 'var(--color-danger)';
      default:
        return 'var(--color-text-muted)';
    }
  };

  return (
    <div className={`progress-area ${isCollapsed ? 'collapsed' : ''}`}>
      <div className="progress-operations">
        {activeOperations.map(operation => (
          <div key={operation.id} className="progress-operation">
            <div className="progress-operation-info">
              <div className="progress-operation-details">
                <h4 className="progress-operation-title">{operation.title}</h4>
                <p className="progress-operation-description">{operation.description}</p>
                
                {/* Progress bar */}
                <div className="progress-bar" style={{ marginTop: 'var(--space-2)' }}>
                  <div 
                    className="progress-bar-fill" 
                    style={{ 
                      width: `${operation.progress}%`,
                      backgroundColor: getStatusColor(operation.status)
                    }}
                  />
                </div>
                
                <div className="progress-operation-meta">
                  <span className="progress-percentage">{operation.progress}%</span>
                  {operation.estimatedTime && (
                    <span className="progress-operation-time">
                      <ClockIcon className="w-3 h-3" />
                      {operation.estimatedTime} remaining
                    </span>
                  )}
                  {operation.elapsedTime && (
                    <span className="progress-operation-time">
                      Elapsed: {operation.elapsedTime}
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="progress-operation-controls">
              {/* Pause/Resume button */}
              {operation.canPause && (
                <button
                  className="global-action-btn"
                  onClick={() => {
                    if (operation.status === 'running') {
                      onPauseOperation?.(operation.id);
                    } else {
                      onResumeOperation?.(operation.id);
                    }
                  }}
                  aria-label={operation.status === 'running' ? 'Pause operation' : 'Resume operation'}
                  title={operation.status === 'running' ? 'Pause' : 'Resume'}
                >
                  {operation.status === 'running' ? (
                    <PauseIcon className="w-4 h-4" />
                  ) : (
                    <PlayIcon className="w-4 h-4" />
                  )}
                </button>
              )}

              {/* Minimize button */}
              <button
                className="global-action-btn"
                onClick={() => toggleMinimizeOperation(operation.id)}
                aria-label="Minimize operation"
                title="Minimize"
              >
                {minimizedOperations.has(operation.id) ? (
                  <ChevronDownIcon className="w-4 h-4" />
                ) : (
                  <ChevronUpIcon className="w-4 h-4" />
                )}
              </button>

              {/* Cancel button */}
              {operation.canCancel && (
                <button
                  className="global-action-btn"
                  onClick={() => onCancelOperation?.(operation.id)}
                  aria-label="Cancel operation"
                  title="Cancel"
                  style={{ color: 'var(--color-danger)' }}
                >
                  <XMarkIcon className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Global progress area controls */}
      <div className="progress-area-controls" style={{
        display: 'flex',
        justifyContent: 'flex-end',
        padding: 'var(--space-2) 0 0',
        borderTop: '1px solid var(--color-border)',
        marginTop: 'var(--space-3)'
      }}>
        <button
          className="global-action-btn"
          onClick={toggleCollapse}
          aria-label={isCollapsed ? 'Expand progress area' : 'Collapse progress area'}
          title={isCollapsed ? 'Expand' : 'Collapse'}
        >
          {isCollapsed ? (
            <ChevronDownIcon className="w-4 h-4" />
          ) : (
            <ChevronUpIcon className="w-4 h-4" />
          )}
        </button>
      </div>
    </div>
  );
};