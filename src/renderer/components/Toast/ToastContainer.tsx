import React from 'react';
import { createPortal } from 'react-dom';
import { ToastItem } from './ToastItem';
import { Toast } from './types';

interface ToastContainerProps {
  toasts: Toast[];
  onRemove: (id: string) => void;
  position: Toast['position'];
}

export const ToastContainer: React.FC<ToastContainerProps> = ({
  toasts,
  onRemove,
  position = 'top-right'
}) => {
  // Group toasts by position
  const positionedToasts = toasts.filter(toast => 
    (toast.position || 'top-right') === position
  );

  if (positionedToasts.length === 0) {
    return null;
  }

  const containerClassName = `toast-container ${position}`;

  const container = (
    <div className={containerClassName}>
      {/* Screen reader announcements */}
      <div className="sr-only">
        {positionedToasts.map(toast => (
          <div
            key={`sr-${toast.id}`}
            aria-live={toast.ariaLive}
            aria-atomic="true"
            role={toast.role}
          >
            {toast.title && `${toast.title}: `}{toast.message}
          </div>
        ))}
      </div>
      
      {/* Visual toasts */}
      {positionedToasts.map(toast => (
        <ToastItem
          key={toast.id}
          toast={toast}
          onRemove={onRemove}
          position={position}
        />
      ))}
    </div>
  );

  // Render into portal for proper z-index stacking
  return createPortal(container, document.body);
};