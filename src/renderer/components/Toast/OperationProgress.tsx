import React, { useState, useEffect } from 'react';

export type OperationType = 'scan' | 'deletion' | 'backup' | 'restore' | 'export' | 'import';

interface OperationProgressProps {
  operation: OperationType;
  progress: number; // 0-100
  currentItem?: string;
  totalItems?: number;
  processedItems?: number;
  estimatedTimeRemaining?: string;
  canCancel?: boolean;
  canPause?: boolean;
  isPaused?: boolean;
  isMinimized?: boolean;
  error?: string;
  onCancel?: () => void;
  onPause?: () => void;
  onResume?: () => void;
  onMinimize?: () => void;
  onExpand?: () => void;
  className?: string;
}

export const OperationProgress: React.FC<OperationProgressProps> = ({
  operation,
  progress,
  currentItem,
  totalItems,
  processedItems,
  estimatedTimeRemaining,
  canCancel = true,
  canPause = false,
  isPaused = false,
  isMinimized = false,
  error,
  onCancel,
  onPause,
  onResume,
  onMinimize,
  onExpand,
  className = ''
}) => {
  const [displayProgress, setDisplayProgress] = useState(0);

  // Smooth progress animation
  useEffect(() => {
    const startValue = displayProgress;
    const endValue = Math.min(100, Math.max(0, progress));
    const duration = 300;
    const startTime = Date.now();

    const animateProgress = () => {
      const elapsed = Date.now() - startTime;
      const progressRatio = Math.min(elapsed / duration, 1);
      
      // Easing function
      const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3);
      const easedProgress = easeOutCubic(progressRatio);
      
      const currentValue = startValue + (endValue - startValue) * easedProgress;
      setDisplayProgress(currentValue);

      if (progressRatio < 1) {
        requestAnimationFrame(animateProgress);
      }
    };

    requestAnimationFrame(animateProgress);
  }, [progress, displayProgress]);

  const getOperationIcon = () => {
    const iconClass = "w-5 h-5 flex-shrink-0";
    
    switch (operation) {
      case 'scan':
        return (
          <svg className={iconClass} fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
        );
      case 'deletion':
        return (
          <svg className={iconClass} fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
          </svg>
        );
      case 'backup':
        return (
          <svg className={iconClass} fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M9 19l3 3m0 0l3-3m-3 3V10" />
          </svg>
        );
      case 'restore':
        return (
          <svg className={iconClass} fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
          </svg>
        );
      case 'export':
        return (
          <svg className={iconClass} fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
          </svg>
        );
      case 'import':
        return (
          <svg className={iconClass} fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v6m0 0l3-3m-3 3L9 7m3 3v8m-6-4h12" />
          </svg>
        );
      default:
        return (
          <svg className={iconClass} fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
        );
    }
  };

  const getOperationLabel = () => {
    const labels: Record<OperationType, string> = {
      scan: 'Scanning',
      deletion: 'Deleting',
      backup: 'Backing up',
      restore: 'Restoring',
      export: 'Exporting',
      import: 'Importing'
    };
    return labels[operation];
  };

  const getProgressColor = () => {
    if (error) return 'bg-red-500';
    if (isPaused) return 'bg-yellow-500';
    return 'bg-blue-500';
  };

  if (isMinimized) {
    return (
      <div className={`bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-3 shadow-sm ${className}`}>
        <div className="flex items-center gap-3">
          <div className={`text-blue-600 dark:text-blue-400 ${isPaused ? 'text-yellow-600 dark:text-yellow-400' : ''} ${error ? 'text-red-600 dark:text-red-400' : ''}`}>
            {getOperationIcon()}
          </div>
          
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-gray-900 dark:text-gray-100 truncate">
                {getOperationLabel()}
              </span>
              <span className="text-xs text-gray-500 dark:text-gray-400 ml-2">
                {Math.round(displayProgress)}%
              </span>
            </div>
            
            <div className="mt-1 w-full bg-gray-200 dark:bg-gray-700 rounded-full h-1.5 overflow-hidden">
              <div
                className={`h-full transition-all duration-300 ease-out rounded-full ${getProgressColor()}`}
                style={{ width: `${displayProgress}%` }}
              />
            </div>
          </div>

          <div className="flex items-center gap-1">
            {canPause && (
              <button
                onClick={isPaused ? onResume : onPause}
                className="p-1 text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 rounded"
                title={isPaused ? 'Resume' : 'Pause'}
              >
                {isPaused ? (
                  <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM9.555 7.168A1 1 0 008 8.108v3.784a1 1 0 001.555.832l3-2a1 1 0 000-1.664l-3-2z" clipRule="evenodd" />
                  </svg>
                ) : (
                  <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zM7 8a1 1 0 012 0v4a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v4a1 1 0 102 0V8a1 1 0 00-1-1z" clipRule="evenodd" />
                  </svg>
                )}\n              </button>\n            )}\n            \n            <button\n              onClick={onExpand}\n              className=\"p-1 text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 rounded\"\n              title=\"Expand\"\n            >\n              <svg className=\"w-4 h-4\" fill=\"none\" stroke=\"currentColor\" viewBox=\"0 0 24 24\">\n                <path strokeLinecap=\"round\" strokeLinejoin=\"round\" strokeWidth={2} d=\"M4 8V4m0 0h4M4 4l5 5m11-1V4m0 0h-4m4 0l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5l-5-5m5 5v-4m0 4h-4\" />\n              </svg>\n            </button>\n            \n            {canCancel && (\n              <button\n                onClick={onCancel}\n                className=\"p-1 text-gray-500 hover:text-red-600 dark:text-gray-400 dark:hover:text-red-400 rounded\"\n                title=\"Cancel\"\n              >\n                <svg className=\"w-4 h-4\" fill=\"none\" stroke=\"currentColor\" viewBox=\"0 0 24 24\">\n                  <path strokeLinecap=\"round\" strokeLinejoin=\"round\" strokeWidth={2} d=\"M6 18L18 6M6 6l12 12\" />\n                </svg>\n              </button>\n            )}\n          </div>\n        </div>\n      </div>\n    );\n  }\n\n  return (\n    <div className={`bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-4 shadow-sm ${className}`}>\n      {/* Header */}\n      <div className=\"flex items-center justify-between mb-4\">\n        <div className=\"flex items-center gap-3\">\n          <div className={`text-blue-600 dark:text-blue-400 ${isPaused ? 'text-yellow-600 dark:text-yellow-400' : ''} ${error ? 'text-red-600 dark:text-red-400' : ''}`}>\n            {getOperationIcon()}\n          </div>\n          \n          <div>\n            <h3 className=\"text-lg font-semibold text-gray-900 dark:text-gray-100\">\n              {getOperationLabel()}\n              {isPaused && <span className=\"ml-2 text-sm text-yellow-600 dark:text-yellow-400\">(Paused)</span>}\n              {error && <span className=\"ml-2 text-sm text-red-600 dark:text-red-400\">(Error)</span>}\n            </h3>\n            \n            {totalItems && processedItems !== undefined && (\n              <p className=\"text-sm text-gray-600 dark:text-gray-400\">\n                {processedItems} of {totalItems} items processed\n              </p>\n            )}\n          </div>\n        </div>\n        \n        <div className=\"flex items-center gap-2\">\n          <span className=\"text-2xl font-bold text-gray-900 dark:text-gray-100\">\n            {Math.round(displayProgress)}%\n          </span>\n          \n          {onMinimize && (\n            <button\n              onClick={onMinimize}\n              className=\"p-1 text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 rounded\"\n              title=\"Minimize\"\n            >\n              <svg className=\"w-4 h-4\" fill=\"none\" stroke=\"currentColor\" viewBox=\"0 0 24 24\">\n                <path strokeLinecap=\"round\" strokeLinejoin=\"round\" strokeWidth={2} d=\"M20 12H4\" />\n              </svg>\n            </button>\n          )}\n        </div>\n      </div>\n      \n      {/* Progress Bar */}\n      <div className=\"mb-4\">\n        <div className=\"w-full bg-gray-200 dark:bg-gray-700 rounded-full h-3 overflow-hidden relative\">\n          {isPaused && (\n            <div className=\"absolute inset-0 bg-gray-400 dark:bg-gray-600 opacity-30 rounded-full\" />\n          )}\n          <div\n            className={`h-full transition-all duration-300 ease-out rounded-full ${getProgressColor()} relative overflow-hidden`}\n            style={{ width: `${displayProgress}%` }}\n          >\n            {!isPaused && !error && (\n              <div className=\"absolute inset-0 bg-white opacity-20 animate-progress-sweep\" />\n            )}\n          </div>\n        </div>\n      </div>\n      \n      {/* Current Item & Details */}\n      {(currentItem || estimatedTimeRemaining) && (\n        <div className=\"mb-4 space-y-2 text-sm text-gray-600 dark:text-gray-400\">\n          {currentItem && (\n            <div className=\"flex items-start gap-2\">\n              <span className=\"font-medium min-w-0 flex-shrink-0\">Processing:</span>\n              <span className=\"truncate font-mono text-xs bg-gray-100 dark:bg-gray-700 px-2 py-1 rounded\">\n                {currentItem}\n              </span>\n            </div>\n          )}\n          \n          {estimatedTimeRemaining && (\n            <div className=\"flex items-center gap-2\">\n              <span className=\"font-medium\">Time remaining:</span>\n              <span>{estimatedTimeRemaining}</span>\n            </div>\n          )}\n        </div>\n      )}\n      \n      {/* Error Message */}\n      {error && (\n        <div className=\"mb-4 p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg\">\n          <div className=\"flex items-start gap-2\">\n            <svg className=\"w-5 h-5 text-red-500 flex-shrink-0 mt-0.5\" fill=\"currentColor\" viewBox=\"0 0 20 20\">\n              <path fillRule=\"evenodd\" d=\"M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z\" clipRule=\"evenodd\" />\n            </svg>\n            <div>\n              <h4 className=\"font-medium text-red-800 dark:text-red-200 mb-1\">Operation Error</h4>\n              <p className=\"text-red-700 dark:text-red-300\">{error}</p>\n            </div>\n          </div>\n        </div>\n      )}\n      \n      {/* Action Buttons */}\n      <div className=\"flex items-center justify-end gap-3\">\n        {canPause && (\n          <button\n            onClick={isPaused ? onResume : onPause}\n            disabled={!!error}\n            className=\"px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-200 bg-gray-100 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors\"\n          >\n            {isPaused ? 'Resume' : 'Pause'}\n          </button>\n        )}\n        \n        {canCancel && (\n          <button\n            onClick={onCancel}\n            className=\"px-4 py-2 text-sm font-medium text-white bg-red-600 border border-red-600 rounded-lg hover:bg-red-700 hover:border-red-700 transition-colors\"\n          >\n            Cancel\n          </button>\n        )}\n      </div>\n    </div>\n  );\n};