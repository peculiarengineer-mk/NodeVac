import React from 'react';

interface LoadingOverlayProps {
  isVisible?: boolean;
  message?: string;
  progress?: number;
  variant?: 'spinner' | 'dots' | 'pulse' | 'bars';
  size?: 'sm' | 'md' | 'lg';
  backdrop?: boolean;
  onCancel?: () => void;
  className?: string;
}

export const LoadingOverlay: React.FC<LoadingOverlayProps> = ({
  isVisible = true,
  message = 'Loading...',
  progress,
  variant = 'spinner',
  size = 'md',
  backdrop = true,
  onCancel,
  className = ''
}) => {
  if (!isVisible) return null;

  const sizes = {
    sm: { container: 'w-8 h-8', text: 'text-sm' },
    md: { container: 'w-12 h-12', text: 'text-base' },
    lg: { container: 'w-16 h-16', text: 'text-lg' }
  };

  const renderLoader = () => {
    const containerClass = sizes[size].container;
    
    switch (variant) {
      case 'spinner':
        return (
          <div className={`${containerClass} relative`}>
            <div className="absolute inset-0 border-4 border-gray-200 dark:border-gray-700 rounded-full"></div>
            <div className="absolute inset-0 border-4 border-transparent border-t-blue-500 rounded-full animate-spin"></div>
          </div>
        );

      case 'dots':
        return (
          <div className="flex space-x-2">
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className={`${size === 'sm' ? 'w-2 h-2' : size === 'md' ? 'w-3 h-3' : 'w-4 h-4'} bg-blue-500 rounded-full animate-bounce`}
                style={{ animationDelay: `${i * 0.15}s` }}
              />
            ))}
          </div>
        );

      case 'pulse':
        return (
          <div className={`${containerClass} bg-blue-500 rounded-full animate-pulse-gentle`} />
        );

      case 'bars':
        return (
          <div className="flex space-x-1 items-end">
            {[0, 1, 2, 3, 4].map((i) => (
              <div
                key={i}
                className={`${size === 'sm' ? 'w-1' : size === 'md' ? 'w-1.5' : 'w-2'} bg-blue-500 rounded-sm animate-pulse`}
                style={{
                  height: `${[6, 12, 8, 16, 10][i] * (size === 'sm' ? 0.5 : size === 'md' ? 1 : 1.5)}px`,
                  animationDelay: `${i * 0.1}s`
                }}
              />
            ))}
          </div>
        );

      default:
        return null;
    }
  };

  const content = (
    <div className="flex flex-col items-center justify-center space-y-4">
      {renderLoader()}
      
      {message && (
        <div className={`${sizes[size].text} font-medium text-gray-900 dark:text-gray-100 text-center max-w-sm`}>
          {message}
        </div>
      )}
      
      {typeof progress === 'number' && (
        <div className="w-64 space-y-2">
          <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
            <div
              className="bg-blue-500 h-2 rounded-full transition-all duration-300 ease-out"
              style={{ width: `${Math.min(100, Math.max(0, progress))}%` }}
            />
          </div>
          <div className="text-center text-sm text-gray-600 dark:text-gray-400">
            {Math.round(progress)}%
          </div>
        </div>
      )}
      
      {onCancel && (
        <button
          onClick={onCancel}
          className="mt-4 px-4 py-2 bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-gray-200 rounded-md hover:bg-gray-300 dark:hover:bg-gray-600 transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          Cancel
        </button>
      )}
    </div>
  );

  if (backdrop) {
    return (
      <div className={`fixed inset-0 z-50 flex items-center justify-center ${className}`}>
        <div className="absolute inset-0 bg-black bg-opacity-50 backdrop-blur-sm" />
        <div className="relative bg-white dark:bg-gray-800 rounded-lg p-8 shadow-xl border border-gray-200 dark:border-gray-700">
          {content}
        </div>
      </div>
    );
  }

  return (
    <div className={`flex items-center justify-center p-8 ${className}`}>
      {content}
    </div>
  );
};

interface InlineLoadingProps {
  size?: 'xs' | 'sm' | 'md';
  message?: string;
  className?: string;
}

export const InlineLoading: React.FC<InlineLoadingProps> = ({
  size = 'sm',
  message,
  className = ''
}) => {
  const sizes = {
    xs: 'w-4 h-4',
    sm: 'w-5 h-5',
    md: 'w-6 h-6'
  };

  return (
    <div className={`flex items-center space-x-2 ${className}`}>
      <div className={`${sizes[size]} relative`}>
        <div className="absolute inset-0 border-2 border-gray-200 dark:border-gray-700 rounded-full"></div>
        <div className="absolute inset-0 border-2 border-transparent border-t-blue-500 rounded-full animate-spin"></div>
      </div>
      {message && (
        <span className="text-sm text-gray-600 dark:text-gray-400">{message}</span>
      )}
    </div>
  );
};

interface LoadingStateProps {
  isLoading?: boolean;
  children: React.ReactNode;
  fallback?: React.ReactNode;
  className?: string;
}

export const LoadingState: React.FC<LoadingStateProps> = ({
  isLoading = false,
  children,
  fallback,
  className = ''
}) => {
  if (isLoading) {
    return (
      <div className={className}>
        {fallback || <InlineLoading message="Loading..." />}
      </div>
    );
  }

  return <div className={className}>{children}</div>;
};