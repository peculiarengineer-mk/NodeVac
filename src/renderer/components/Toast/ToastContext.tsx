import React, { createContext, useContext, useCallback, useState, useEffect } from 'react';
import { Toast, ToastOptions, ToastContextValue, ProgressToast } from './types';

const ToastContext = createContext<ToastContextValue | undefined>(undefined);

interface ToastProviderProps {
  children: React.ReactNode;
  defaultPosition?: Toast['position'];
  defaultDuration?: number;
  maxToasts?: number;
}

let toastIdCounter = 0;

export const ToastProvider: React.FC<ToastProviderProps> = ({
  children,
  defaultPosition = 'top-right',
  defaultDuration = 5000,
  maxToasts = 5
}) => {
  const [toasts, setToasts] = useState<Toast[]>([]);

  // Auto-dismiss toasts
  useEffect(() => {
    const timers: { [key: string]: NodeJS.Timeout } = {};

    toasts.forEach((toast) => {
      if (toast.duration && toast.duration > 0 && !toast.persistent) {
        timers[toast.id] = setTimeout(() => {
          removeToast(toast.id);
        }, toast.duration);
      }
    });

    return () => {
      Object.values(timers).forEach(clearTimeout);
    };
  }, [toasts]);

  // Keyboard navigation support
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        // Dismiss the most recent dismissible toast
        const dismissibleToast = toasts
          .filter(toast => toast.dismissible !== false)
          .sort((a, b) => b.createdAt - a.createdAt)[0];
        
        if (dismissibleToast) {
          removeToast(dismissibleToast.id);
        }
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [toasts]);

  const addToast = useCallback((message: string, options: ToastOptions = {}): string => {
    const id = `toast-${++toastIdCounter}`;
    
    const newToast: Toast = {
      id,
      type: options.type || 'info',
      title: options.title,
      message,
      duration: options.duration !== undefined ? options.duration : defaultDuration,
      position: options.position || defaultPosition,
      animation: options.animation || 'slide',
      persistent: options.persistent || false,
      actions: options.actions,
      dismissible: options.dismissible !== false, // Default to true
      onDismiss: options.onDismiss,
      createdAt: Date.now(),
      ariaLive: options.ariaLive || (options.type === 'error' ? 'assertive' : 'polite'),
      role: options.role || (options.type === 'error' ? 'alert' : undefined)
    };

    setToasts(prev => {
      const newToasts = [newToast, ...prev];
      
      // Limit maximum number of toasts
      if (newToasts.length > maxToasts) {
        return newToasts.slice(0, maxToasts);
      }
      
      return newToasts;
    });

    return id;
  }, [defaultPosition, defaultDuration, maxToasts]);

  const removeToast = useCallback((id: string) => {
    setToasts(prev => {
      const toast = prev.find(t => t.id === id);
      if (toast?.onDismiss) {
        toast.onDismiss();
      }
      return prev.filter(t => t.id !== id);
    });
  }, []);

  const clearToasts = useCallback(() => {
    setToasts([]);
  }, []);

  // Convenience methods
  const success = useCallback((message: string, options: Omit<ToastOptions, 'type'> = {}) => {
    return addToast(message, { ...options, type: 'success' });
  }, [addToast]);

  const error = useCallback((message: string, options: Omit<ToastOptions, 'type'> = {}) => {
    return addToast(message, { ...options, type: 'error', ariaLive: 'assertive', role: 'alert' });
  }, [addToast]);

  const warning = useCallback((message: string, options: Omit<ToastOptions, 'type'> = {}) => {
    return addToast(message, { ...options, type: 'warning' });
  }, [addToast]);

  const info = useCallback((message: string, options: Omit<ToastOptions, 'type'> = {}) => {
    return addToast(message, { ...options, type: 'info' });
  }, [addToast]);

  // Progress toast methods
  const progress = useCallback((message: string, progressValue: number, options: Omit<ToastOptions, 'type' | 'persistent'> = {}) => {
    const progressToast: ProgressToast = {
      id: `progress-toast-${++toastIdCounter}`,
      type: 'info',
      message,
      progress: progressValue,
      showProgress: true,
      persistent: true,
      dismissible: false,
      duration: 0,
      position: options.position || defaultPosition,
      animation: options.animation || 'slide',
      actions: options.actions,
      onDismiss: options.onDismiss,
      createdAt: Date.now(),
      ariaLive: 'polite'
    } as ProgressToast & Toast;

    setToasts(prev => [progressToast, ...prev]);
    return progressToast.id;
  }, [defaultPosition]);

  const updateProgress = useCallback((id: string, progressValue: number, newMessage?: string) => {
    setToasts(prev => prev.map(toast => {
      if (toast.id === id && 'progress' in toast) {
        return {
          ...toast,
          progress: progressValue,
          message: newMessage || toast.message
        } as ProgressToast & Toast;
      }
      return toast;
    }));
  }, []);

  const value: ToastContextValue = {
    toasts,
    addToast,
    removeToast,
    clearToasts,
    success,
    error,
    warning,
    info,
    progress,
    updateProgress
  };

  return (
    <ToastContext.Provider value={value}>
      {children}
    </ToastContext.Provider>
  );
};

export const useToast = (): ToastContextValue => {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return context;
};