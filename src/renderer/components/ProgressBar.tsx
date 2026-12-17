import React from 'react';
import { formatBytes } from '../utils/format';

interface ProgressBarProps {
  current: number;
  total?: number;
  label?: string;
  showPercentage?: boolean;
  showBytes?: boolean;
  color?: 'blue' | 'green' | 'red' | 'yellow';
  animate?: boolean;
}

const ProgressBar: React.FC<ProgressBarProps> = ({
  current,
  total,
  label,
  showPercentage = true,
  showBytes = false,
  color = 'blue',
  animate = true
}) => {
  const percentage = total ? Math.round((current / total) * 100) : 0;
  const isIndeterminate = !total;

  const colorClasses = {
    blue: 'bg-[var(--color-primary)]',
    green: 'bg-[var(--color-success)]', 
    red: 'bg-[var(--color-danger)]',
    yellow: 'bg-[var(--color-warning)]'
  };

  return (
    <div className="w-full">
      {label && (
        <div className="flex justify-between items-center mb-2">
          <span className="text-sm font-medium text-[var(--color-text-secondary)]">{label}</span>
          {showPercentage && !isIndeterminate && (
            <span className="text-sm font-medium text-[var(--color-text-secondary)]">{percentage}%</span>
          )}
        </div>
      )}
      
      <div className="w-full bg-[var(--color-surface-tertiary)] rounded-full h-2.5 overflow-hidden">
        {isIndeterminate ? (
          <div 
            className={`h-full ${colorClasses[color]} rounded-full ${
              animate ? 'animate-pulse' : ''
            }`}
            style={{ width: '45%' }}
          />
        ) : (
          <div 
            className={`h-full ${colorClasses[color]} rounded-full transition-all duration-500 ease-out`}
            style={{ width: `${percentage}%` }}
          />
        )}
      </div>
      
      {showBytes && (
        <div className="flex justify-between items-center mt-2">
          <span className="text-xs text-[var(--color-text-tertiary)]">
            {formatBytes(current)}
          </span>
          {total && (
            <span className="text-xs text-[var(--color-text-tertiary)]">
              {formatBytes(total)}
            </span>
          )}
        </div>
      )}
    </div>
  );
};

export default ProgressBar;