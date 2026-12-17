import React from 'react';

interface ScanButtonProps {
  onClick: () => void;
  isScanning?: boolean;
  disabled?: boolean;
  size?: 'small' | 'medium' | 'large';
}

const ScanButton: React.FC<ScanButtonProps> = ({ 
  onClick, 
  isScanning = false, 
  disabled = false,
  size = 'large' 
}) => {
  const sizeClasses = {
    small: 'px-4 py-2 text-sm',
    medium: 'px-6 py-3 text-base',
    large: 'px-8 py-4 text-lg'
  };

  return (
    <button
      onClick={onClick}
      disabled={disabled || isScanning}
      className={`
        ${sizeClasses[size]}
        bg-gradient-to-r from-blue-500 to-indigo-600 
        text-white font-semibold rounded-lg shadow-lg 
        hover:shadow-xl transform hover:scale-105 
        transition-all duration-200
        disabled:opacity-50 disabled:cursor-not-allowed
        disabled:hover:scale-100 disabled:hover:shadow-lg
        inline-flex items-center gap-3
      `}
    >
      {isScanning ? (
        <>
          <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
            <circle 
              className="opacity-25" 
              cx="12" 
              cy="12" 
              r="10" 
              stroke="currentColor" 
              strokeWidth="4"
              fill="none"
            />
            <path 
              className="opacity-75" 
              fill="currentColor" 
              d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
            />
          </svg>
          Scanning...
        </>
      ) : (
        <>
          <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path 
              strokeLinecap="round" 
              strokeLinejoin="round" 
              strokeWidth={2} 
              d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" 
            />
          </svg>
          Start Scan
        </>
      )}
    </button>
  );
};

export default ScanButton;