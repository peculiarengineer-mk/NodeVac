import React, { useState, useEffect, useRef } from 'react';
import { Toast, ProgressToast } from './types';

interface ToastItemProps {
  toast: Toast;
  onRemove: (id: string) => void;
  position: Toast['position'];
}

export const ToastItem: React.FC<ToastItemProps> = ({ toast, onRemove, position }) => {
  const [isVisible, setIsVisible] = useState(false);
  const [isExiting, setIsExiting] = useState(false);
  const toastRef = useRef<HTMLDivElement>(null);
  const timeoutRef = useRef<NodeJS.Timeout>();

  // Show toast on mount
  useEffect(() => {
    const timer = setTimeout(() => setIsVisible(true), 50);
    return () => clearTimeout(timer);
  }, []);

  // Auto-dismiss logic
  useEffect(() => {
    if (toast.duration && toast.duration > 0 && !toast.persistent) {
      timeoutRef.current = setTimeout(() => {
        handleRemove();
      }, toast.duration);
    }

    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, [toast.duration, toast.persistent]);

  const handleRemove = () => {
    setIsExiting(true);
    setTimeout(() => onRemove(toast.id), 250); // Wait for exit animation
  };

  const handleMouseEnter = () => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }
  };

  const handleMouseLeave = () => {
    if (toast.duration && toast.duration > 0 && !toast.persistent) {
      timeoutRef.current = setTimeout(() => {
        handleRemove();
      }, toast.duration);
    }
  };

  const getAnimationClass = () => {
    const { animation = 'slide' } = toast;
    const isTop = position?.includes('top');
    const isLeft = position?.includes('left');
    const isCenter = position?.includes('center');

    if (isExiting) {
      if (animation === 'scale') return 'animate-toast-scale-out';
      if (isCenter) return isTop ? 'animate-toast-slide-out-up' : 'animate-toast-slide-out-down';
      return isLeft ? 'animate-toast-slide-out-left' : 'animate-toast-slide-out-right';
    }

    if (isVisible) {
      if (animation === 'scale') return 'animate-toast-scale-in';
      if (isCenter) return isTop ? 'animate-toast-slide-in-down' : 'animate-toast-slide-in-up';
      return isLeft ? 'animate-toast-slide-in-left' : 'animate-toast-slide-in-right';
    }

    return '';
  };

  const getTypeStyles = () => {
    const baseStyles = 'border-l-4 text-sm';
    
    switch (toast.type) {
      case 'success':
        return `${baseStyles} bg-green-50 dark:bg-green-900/20 border-green-400 text-green-800 dark:text-green-200`;
      case 'error':
        return `${baseStyles} bg-red-50 dark:bg-red-900/20 border-red-400 text-red-800 dark:text-red-200`;
      case 'warning':
        return `${baseStyles} bg-yellow-50 dark:bg-yellow-900/20 border-yellow-400 text-yellow-800 dark:text-yellow-200`;
      case 'info':
      default:
        return `${baseStyles} bg-blue-50 dark:bg-blue-900/20 border-blue-400 text-blue-800 dark:text-blue-200`;
    }
  };

  const getIcon = () => {
    const iconClass = "w-5 h-5 flex-shrink-0";
    
    switch (toast.type) {
      case 'success':
        return (
          <svg className={iconClass} fill="currentColor" viewBox="0 0 20 20" aria-hidden="true">
            <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
          </svg>
        );
      case 'error':
        return (
          <svg className={iconClass} fill="currentColor" viewBox="0 0 20 20" aria-hidden="true">
            <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
          </svg>
        );
      case 'warning':
        return (
          <svg className={iconClass} fill="currentColor" viewBox="0 0 20 20" aria-hidden="true">
            <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
          </svg>
        );
      case 'info':
      default:
        return (
          <svg className={iconClass} fill="currentColor" viewBox="0 0 20 20" aria-hidden="true">
            <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
          </svg>
        );
    }
  };

  const isProgressToast = 'progress' in toast && (toast as any).showProgress;
  const progressToast = toast as ProgressToast & Toast;

  return (
    <div
      ref={toastRef}
      className={`toast-item ${getTypeStyles()} ${getAnimationClass()}`}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      role={toast.role || 'status'}
      aria-live={toast.ariaLive}
      aria-atomic="true"
    >
      <div className="flex items-start gap-3">
        {getIcon()}
        
        <div className="flex-1 min-w-0">
          {toast.title && (
            <h4 className="font-medium mb-1">{toast.title}</h4>
          )}
          <p className="text-sm">{toast.message}</p>
          
          {isProgressToast && (
            <div className="mt-2">
              <div className="flex justify-between text-xs mb-1">
                <span>Progress</span>
                <span>{Math.round(progressToast.progress)}%</span>
              </div>
              <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                <div
                  className="h-2 rounded-full transition-all duration-300 ease-out bg-current"
                  style={{ width: `${progressToast.progress}%` }}
                />
              </div>
            </div>
          )}
          
          {toast.actions && toast.actions.length > 0 && (
            <div className="flex gap-2 mt-3">
              {toast.actions.map((action, index) => (
                <button
                  key={index}
                  onClick={action.handler}
                  className={`px-3 py-1 text-xs rounded font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 ${
                    action.style === 'primary'
                      ? 'bg-current text-white hover:opacity-90'
                      : action.style === 'danger'
                      ? 'bg-red-600 text-white hover:bg-red-700 focus:ring-red-500'
                      : 'bg-white dark:bg-gray-800 text-current border border-current hover:bg-gray-50 dark:hover:bg-gray-700'
                  }`}
                >
                  {action.label}
                </button>
              ))}
            </div>
          )}
        </div>
        
        {toast.dismissible !== false && (
          <button
            onClick={handleRemove}
            className="flex-shrink-0 ml-4 p-1 rounded hover:bg-black hover:bg-opacity-10 dark:hover:bg-white dark:hover:bg-opacity-10 transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-current"
            aria-label="Dismiss notification"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        )}
      </div>
    </div>
  );
};