import React from 'react';
import { useToast } from './ToastContext';
import { ToastContainer } from './ToastContainer';
import { ToastPosition } from './types';

const TOAST_POSITIONS: ToastPosition[] = [
  'top-right',
  'top-left',
  'bottom-right',
  'bottom-left',
  'top-center',
  'bottom-center'
];

export const ToastManager: React.FC = () => {
  const { toasts, removeToast } = useToast();

  return (
    <>
      {TOAST_POSITIONS.map(position => (
        <ToastContainer
          key={position}
          toasts={toasts}
          onRemove={removeToast}
          position={position}
        />
      ))}
    </>
  );
};