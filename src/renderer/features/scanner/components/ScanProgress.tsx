import React from 'react';
import { ScanProgress as ScanProgressType } from '../types';

interface ScanProgressProps {
  progress: ScanProgressType;
  onStop: () => void;
}

export const ScanProgress: React.FC<ScanProgressProps> = ({ progress, onStop }) => {
  const percentage = progress.percentage || 0;
  
  return (
    <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 p-4 m-4 rounded-lg">
      <div className="flex items-center justify-between mb-2">
        <h3 className="text-sm font-medium text-blue-900 dark:text-blue-100">
          Scanning in progress...
        </h3>
        <button
          onClick={onStop}
          className="text-sm text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300"
        >
          Stop
        </button>
      </div>
      
      <div className="mb-2">
        <div className="flex justify-between text-sm text-blue-700 dark:text-blue-300 mb-1">
          <span>{progress.current}</span>
          <span>{percentage.toFixed(1)}%</span>
        </div>
        <div className="w-full bg-blue-200 dark:bg-blue-800 rounded-full h-2">
          <div
            className="bg-blue-600 dark:bg-blue-400 h-2 rounded-full transition-all duration-300"
            style={{ width: `${percentage}%` }}
          />
        </div>
      </div>
      
      <div className="grid grid-cols-3 gap-4 text-xs text-blue-700 dark:text-blue-300">
        <div>
          <span className="block text-blue-500 dark:text-blue-400">Processed</span>
          <span className="font-medium">{progress.processed.toLocaleString()}</span>
        </div>
        <div>
          <span className="block text-blue-500 dark:text-blue-400">Elapsed</span>
          <span className="font-medium">{formatDuration(progress.elapsed)}</span>
        </div>
        <div>
          <span className="block text-blue-500 dark:text-blue-400">Remaining</span>
          <span className="font-medium">
            {progress.estimated > 0 ? formatDuration(progress.estimated) : 'Calculating...'}
          </span>
        </div>
      </div>
    </div>
  );
};

function formatDuration(ms: number): string {
  const seconds = Math.floor(ms / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  
  if (hours > 0) {
    return `${hours}h ${minutes % 60}m`;
  } else if (minutes > 0) {
    return `${minutes}m ${seconds % 60}s`;
  } else {
    return `${seconds}s`;
  }
}