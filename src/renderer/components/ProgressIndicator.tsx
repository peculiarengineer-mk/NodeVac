import React, { useState, useEffect } from 'react';

interface ProgressIndicatorProps {
  value: number; // 0-100
  label?: string;
  subLabel?: string;
  variant?: 'linear' | 'circular' | 'ring' | 'steps';
  size?: 'sm' | 'md' | 'lg';
  color?: 'primary' | 'success' | 'warning' | 'danger';
  showPercentage?: boolean;
  animated?: boolean;
  indeterminate?: boolean;
  className?: string;
}

export const ProgressIndicator: React.FC<ProgressIndicatorProps> = ({
  value,
  label,
  subLabel,
  variant = 'linear',
  size = 'md',
  color = 'primary',
  showPercentage = true,
  animated = true,
  indeterminate = false,
  className = ''
}) => {
  const [displayValue, setDisplayValue] = useState(0);

  // Smooth animation for progress value changes
  useEffect(() => {
    if (!animated || indeterminate) {
      setDisplayValue(value);
      return;
    }

    const startValue = displayValue;
    const endValue = Math.min(100, Math.max(0, value));
    const duration = 500; // Animation duration in ms
    const startTime = Date.now();

    const animateProgress = () => {
      const elapsed = Date.now() - startTime;
      const progress = Math.min(elapsed / duration, 1);
      
      // Easing function for smooth animation
      const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3);
      const easedProgress = easeOutCubic(progress);
      
      const currentValue = startValue + (endValue - startValue) * easedProgress;
      setDisplayValue(currentValue);

      if (progress < 1) {
        requestAnimationFrame(animateProgress);
      }
    };

    requestAnimationFrame(animateProgress);
  }, [value, animated, indeterminate, displayValue]);

  const colors = {
    primary: {
      bg: 'bg-blue-500',
      border: 'border-blue-500',
      text: 'text-blue-600'
    },
    success: {
      bg: 'bg-green-500',
      border: 'border-green-500',
      text: 'text-green-600'
    },
    warning: {
      bg: 'bg-yellow-500',
      border: 'border-yellow-500',
      text: 'text-yellow-600'
    },
    danger: {
      bg: 'bg-red-500',
      border: 'border-red-500',
      text: 'text-red-600'
    }
  };

  const sizes = {
    sm: { height: 'h-1', text: 'text-sm', circle: 'w-6 h-6' },
    md: { height: 'h-2', text: 'text-base', circle: 'w-8 h-8' },
    lg: { height: 'h-3', text: 'text-lg', circle: 'w-12 h-12' }
  };

  const renderLinearProgress = () => (
    <div className={`w-full ${className}`}>
      {(label || showPercentage) && (
        <div className="flex justify-between items-center mb-2">
          {label && (
            <span className={`font-medium ${colors[color].text} ${sizes[size].text}`}>
              {label}
            </span>
          )}
          {showPercentage && (
            <span className={`${colors[color].text} ${sizes[size].text}`}>
              {Math.round(displayValue)}%
            </span>
          )}
        </div>
      )}
      
      <div className={`w-full bg-gray-200 dark:bg-gray-700 rounded-full ${sizes[size].height} overflow-hidden`}>
        <div
          className={`
            ${colors[color].bg} 
            ${sizes[size].height} 
            rounded-full 
            transition-all 
            duration-300 
            ease-out
            ${indeterminate ? 'animate-pulse' : ''}
          `}
          style={{ 
            width: indeterminate ? '45%' : `${displayValue}%`,
            transform: indeterminate ? 'translateX(-100%)' : 'none',
            animation: indeterminate ? 'shimmer 2s infinite ease-in-out' : 'none'
          }}
        />
      </div>
      
      {subLabel && (
        <div className="mt-2 text-sm text-gray-600 dark:text-gray-400">
          {subLabel}
        </div>
      )}
    </div>
  );

  const renderCircularProgress = () => {
    const circumference = 2 * Math.PI * 16; // radius of 16
    const strokeDashoffset = circumference - (displayValue / 100) * circumference;

    return (
      <div className={`relative ${sizes[size].circle} ${className}`}>
        <svg className="transform -rotate-90 w-full h-full" viewBox="0 0 36 36">
          {/* Background circle */}
          <circle
            cx="18"
            cy="18"
            r="16"
            fill="none"
            className="stroke-current text-gray-200 dark:text-gray-700"
            strokeWidth="3"
          />
          {/* Progress circle */}
          <circle
            cx="18"
            cy="18"
            r="16"
            fill="none"
            className={`stroke-current ${colors[color].text}`}
            strokeWidth="3"
            strokeDasharray={circumference}
            strokeDashoffset={indeterminate ? 0 : strokeDashoffset}
            strokeLinecap="round"
            style={{
              transition: indeterminate ? 'none' : 'stroke-dashoffset 0.3s ease-out',
              animation: indeterminate ? 'spin 2s linear infinite' : 'none'
            }}
          />
        </svg>
        
        {/* Center content */}
        <div className="absolute inset-0 flex items-center justify-center">
          {showPercentage && !indeterminate && (
            <span className={`font-semibold ${colors[color].text} ${sizes[size].text}`}>
              {Math.round(displayValue)}%
            </span>
          )}
        </div>
        
        {label && (
          <div className="mt-2 text-center">
            <div className={`font-medium ${colors[color].text} ${sizes[size].text}`}>
              {label}
            </div>
            {subLabel && (
              <div className="text-sm text-gray-600 dark:text-gray-400">
                {subLabel}
              </div>
            )}
          </div>
        )}
      </div>
    );
  };

  const renderRingProgress = () => {
    const strokeWidth = size === 'sm' ? 2 : size === 'md' ? 3 : 4;
    const radius = size === 'sm' ? 14 : size === 'md' ? 18 : 22;
    const circumference = 2 * Math.PI * radius;
    const strokeDashoffset = circumference - (displayValue / 100) * circumference;

    return (
      <div className={`relative inline-flex items-center justify-center ${className}`}>
        <svg 
          className={`transform -rotate-90 ${
            size === 'sm' ? 'w-8 h-8' : size === 'md' ? 'w-12 h-12' : 'w-16 h-16'
          }`} 
          viewBox={`0 0 ${(radius + strokeWidth) * 2} ${(radius + strokeWidth) * 2}`}
        >
          {/* Background ring */}
          <circle
            cx={radius + strokeWidth}
            cy={radius + strokeWidth}
            r={radius}
            fill="none"
            className="stroke-current text-gray-200 dark:text-gray-700"
            strokeWidth={strokeWidth}
          />
          {/* Progress ring */}
          <circle
            cx={radius + strokeWidth}
            cy={radius + strokeWidth}
            r={radius}
            fill="none"
            className={`stroke-current ${colors[color].text}`}
            strokeWidth={strokeWidth}
            strokeDasharray={circumference}
            strokeDashoffset={indeterminate ? 0 : strokeDashoffset}
            strokeLinecap="round"
            style={{
              transition: indeterminate ? 'none' : 'stroke-dashoffset 0.3s ease-out',
              animation: indeterminate ? 'spin 2s linear infinite' : 'none'
            }}
          />
        </svg>
        
        {/* Center content */}
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          {showPercentage && !indeterminate && (
            <span className={`font-bold ${colors[color].text} ${
              size === 'sm' ? 'text-xs' : size === 'md' ? 'text-sm' : 'text-base'
            }`}>
              {Math.round(displayValue)}%
            </span>
          )}
          {label && (
            <span className={`text-center ${
              size === 'sm' ? 'text-xs' : 'text-sm'
            } text-gray-600 dark:text-gray-400 leading-tight`}>
              {label}
            </span>
          )}
        </div>
      </div>
    );
  };

  const renderStepsProgress = () => {
    const steps = Array.from({ length: 5 }, (_, i) => i);
    const activeSteps = Math.floor((displayValue / 100) * steps.length);

    return (
      <div className={`flex items-center space-x-2 ${className}`}>
        {steps.map((step, index) => (
          <div
            key={step}
            className={`
              flex-1 
              ${sizes[size].height} 
              rounded-full 
              transition-all 
              duration-300 
              ease-out
              ${index < activeSteps 
                ? colors[color].bg 
                : 'bg-gray-200 dark:bg-gray-700'
              }
            `}
          />
        ))}
        
        {(label || showPercentage) && (
          <div className="ml-4 flex flex-col">
            {label && (
              <span className={`font-medium ${colors[color].text} ${sizes[size].text}`}>
                {label}
              </span>
            )}
            {showPercentage && (
              <span className={`${colors[color].text} ${sizes[size].text}`}>
                {Math.round(displayValue)}%
              </span>
            )}
          </div>
        )}
      </div>
    );
  };

  switch (variant) {
    case 'circular':
      return renderCircularProgress();
    case 'ring':
      return renderRingProgress();
    case 'steps':
      return renderStepsProgress();
    default:
      return renderLinearProgress();
  }
};

// Convenience component for task progress with ETA
interface TaskProgressProps extends Omit<ProgressIndicatorProps, 'variant'> {
  taskName?: string;
  currentItem?: string;
  eta?: string;
  onCancel?: () => void;
}

export const TaskProgress: React.FC<TaskProgressProps> = ({
  taskName = 'Processing...',
  currentItem,
  eta,
  onCancel,
  ...progressProps
}) => (
  <div className="space-y-4">
    <div className="flex justify-between items-center">
      <h3 className="text-lg font-semibold">{taskName}</h3>
      {onCancel && (
        <button
          onClick={onCancel}
          className="text-sm text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
        >
          Cancel
        </button>
      )}
    </div>
    
    <ProgressIndicator {...progressProps} variant="linear" />
    
    <div className="space-y-1 text-sm text-gray-600 dark:text-gray-400">
      {currentItem && (
        <div>Currently processing: <span className="font-medium">{currentItem}</span></div>
      )}
      {eta && (
        <div>Estimated time remaining: <span className="font-medium">{eta}</span></div>
      )}
    </div>
  </div>
);