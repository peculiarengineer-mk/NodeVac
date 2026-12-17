export type ToastType = 'success' | 'error' | 'warning' | 'info';

export type ToastPosition = 
  | 'top-right' 
  | 'top-left' 
  | 'bottom-right' 
  | 'bottom-left' 
  | 'top-center' 
  | 'bottom-center';

export type ToastAnimation = 'slide' | 'scale' | 'fade';

export interface ToastAction {
  label: string;
  handler: () => void;
  style?: 'primary' | 'secondary' | 'danger';
}

export interface Toast {
  id: string;
  type: ToastType;
  title?: string;
  message: string;
  duration?: number; // 0 for persistent
  position?: ToastPosition;
  animation?: ToastAnimation;
  persistent?: boolean;
  actions?: ToastAction[];
  dismissible?: boolean;
  onDismiss?: () => void;
  createdAt: number;
  ariaLive?: 'polite' | 'assertive';
  role?: string;
}

export interface ToastOptions {
  type?: ToastType;
  title?: string;
  duration?: number;
  position?: ToastPosition;
  animation?: ToastAnimation;
  persistent?: boolean;
  actions?: ToastAction[];
  dismissible?: boolean;
  onDismiss?: () => void;
  ariaLive?: 'polite' | 'assertive';
  role?: string;
}

export interface ToastContextValue {
  toasts: Toast[];
  addToast: (message: string, options?: ToastOptions) => string;
  removeToast: (id: string) => void;
  clearToasts: () => void;
  
  // Convenience methods
  success: (message: string, options?: Omit<ToastOptions, 'type'>) => string;
  error: (message: string, options?: Omit<ToastOptions, 'type'>) => string;
  warning: (message: string, options?: Omit<ToastOptions, 'type'>) => string;
  info: (message: string, options?: Omit<ToastOptions, 'type'>) => string;
  
  // Progress toasts
  progress: (message: string, progress: number, options?: Omit<ToastOptions, 'type' | 'persistent'>) => string;
  updateProgress: (id: string, progress: number, message?: string) => void;
}

export interface ProgressToast extends Toast {
  progress: number;
  showProgress: boolean;
}