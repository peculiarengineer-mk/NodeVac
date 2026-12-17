import React, { useEffect, useState } from 'react';
import { CheckCircle, XCircle, AlertCircle, Info, X } from 'lucide-react';

export type ToastType = 'success' | 'error' | 'warning' | 'info';
export type ToastPosition = 'top-right' | 'top-left' | 'bottom-right' | 'bottom-left' | 'top-center' | 'bottom-center';

export interface ToastData {
  id: string;
  type: ToastType;
  title: string;
  message?: string;
  duration?: number;
  actions?: Array<{
    label: string;
    action: () => void;
    variant?: 'primary' | 'secondary';
  }>;
  dismissible?: boolean;
  persistent?: boolean;
}

interface ToastProps extends ToastData {
  onRemove: (id: string) => void;
  position: ToastPosition;
}

const ToastIcon = ({ type }: { type: ToastType }) => {
  const icons = {
    success: CheckCircle,
    error: XCircle,
    warning: AlertCircle,
    info: Info,
  };
  
  const Icon = icons[type];
  return <Icon className="w-5 h-5 flex-shrink-0" />;
};

export const Toast: React.FC<ToastProps> = ({
  id,
  type,
  title,
  message,
  duration = 5000,
  actions = [],
  dismissible = true,
  persistent = false,
  onRemove,
  position,
}) => {
  const [isVisible, setIsVisible] = useState(false);
  const [isExiting, setIsExiting] = useState(false);

  useEffect(() => {
    // Trigger entrance animation
    const timer = setTimeout(() => setIsVisible(true), 10);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (persistent || duration <= 0) return;

    const timer = setTimeout(() => {
      handleRemove();
    }, duration);

    return () => clearTimeout(timer);
  }, [duration, persistent]);

  const handleRemove = () => {
    setIsExiting(true);
    setTimeout(() => {
      onRemove(id);
    }, 250); // Animation duration
  };

  const getAnimationClasses = () => {
    const enterClasses = {
      'top-right': 'animate-toast-slide-in-right',
      'top-left': 'animate-toast-slide-in-left',
      'bottom-right': 'animate-toast-slide-in-right',
      'bottom-left': 'animate-toast-slide-in-left',
      'top-center': 'animate-toast-slide-in-down',
      'bottom-center': 'animate-toast-slide-in-up',
    };

    const exitClasses = {
      'top-right': 'animate-toast-slide-out-right',
      'top-left': 'animate-toast-slide-out-left',
      'bottom-right': 'animate-toast-slide-out-right',
      'bottom-left': 'animate-toast-slide-out-left',
      'top-center': 'animate-toast-slide-out-up',
      'bottom-center': 'animate-toast-slide-out-down',
    };

    if (isExiting) {
      return exitClasses[position];
    }

    return isVisible ? enterClasses[position] : 'opacity-0';
  };

  const getTypeClasses = () => {
    const classes = {
      success: 'border-green-200 dark:border-green-800 bg-green-50 dark:bg-green-900/30',
      error: 'border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-900/30',
      warning: 'border-yellow-200 dark:border-yellow-800 bg-yellow-50 dark:bg-yellow-900/30',
      info: 'border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-900/30',
    };
    return classes[type];
  };

  const getIconClasses = () => {
    const classes = {
      success: 'text-green-600 dark:text-green-400',
      error: 'text-red-600 dark:text-red-400',
      warning: 'text-yellow-600 dark:text-yellow-400',
      info: 'text-blue-600 dark:text-blue-400',
    };
    return classes[type];
  };

  return (
    <div
      className={`
        toast-item
        ${getTypeClasses()}
        ${getAnimationClasses()}
        flex items-start gap-3 p-4 border rounded-lg shadow-lg
        min-w-[300px] max-w-[420px]
      `}
      role="alert"
      aria-live="polite"
      aria-atomic="true"
    >
      <div className={`${getIconClasses()}`}>
        <ToastIcon type={type} />
      </div>
      
      <div className="flex-1 min-w-0">
        <div className="font-medium text-gray-900 dark:text-gray-100 text-sm">
          {title}
        </div>
        {message && (
          <div className="text-gray-700 dark:text-gray-300 text-xs mt-1">
            {message}
          </div>
        )}
        
        {actions.length > 0 && (
          <div className="flex gap-2 mt-3">
            {actions.map((action, index) => (
              <button
                key={index}
                onClick={action.action}
                className={`
                  px-3 py-1 text-xs font-medium rounded transition-colors
                  ${action.variant === 'primary'
                    ? 'bg-blue-600 text-white hover:bg-blue-700'
                    : 'bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-300 dark:hover:bg-gray-600'
                  }
                `}
              >
                {action.label}
              </button>
            ))}
          </div>
        )}
      </div>
      
      {dismissible && (
        <button
          onClick={handleRemove}
          className="flex-shrink-0 p-1 text-gray-400 hover:text-gray-600 dark:text-gray-500 dark:hover:text-gray-300 transition-colors"
          aria-label="Dismiss notification"
        >
          <X className="w-4 h-4" />
        </button>
      )}
      
      {!persistent && duration > 0 && (
        <div 
          className="absolute bottom-0 left-0 h-1 bg-current opacity-30 rounded-b-lg"
          style={{
            animation: `progress-sweep ${duration}ms linear`,
            width: '100%',
          }}
        />
      )}
    </div>
  );
};