import React from 'react';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost' | 'success' | 'warning';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
  loadingText?: string;
  icon?: React.ReactNode;
  iconPosition?: 'left' | 'right';
  fullWidth?: boolean;
}

export const Button: React.FC<ButtonProps> = ({
  children,
  variant = 'primary',
  size = 'md',
  loading = false,
  loadingText,
  icon,
  iconPosition = 'left',
  fullWidth = false,
  className = '',
  disabled,
  ...props
}) => {
  const baseClasses = 'btn transition-all duration-200 ease-in-out relative overflow-hidden';
  
  const variantClasses = {
    primary: 'btn-primary',
    secondary: 'btn-secondary', 
    danger: 'btn-danger',
    success: 'btn-success',
    warning: 'bg-[var(--color-warning)] text-white hover:bg-[var(--color-warning-hover)] active:bg-[var(--color-warning-active)]',
    ghost: 'bg-transparent text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-secondary)] border border-[var(--color-border)] hover:border-[var(--color-border-secondary)]'
  };
  
  const sizeClasses = {
    sm: 'px-3 py-1.5 text-sm gap-1.5',
    md: 'px-4 py-2 text-base gap-2', 
    lg: 'px-6 py-3 text-lg gap-2.5'
  };
  
  const isDisabled = disabled || loading;
  const displayText = loading && loadingText ? loadingText : children;
  
  const spinnerSizes = {
    sm: 'w-3 h-3',
    md: 'w-4 h-4',
    lg: 'w-5 h-5'
  };

  const renderSpinner = () => (
    <div className={`${spinnerSizes[size]} relative`}>
      <div className="absolute inset-0 border-2 border-current opacity-25 rounded-full"></div>
      <div className="absolute inset-0 border-2 border-transparent border-t-current rounded-full animate-spin"></div>
    </div>
  );

  const renderIcon = () => {
    if (loading) return renderSpinner();
    if (!icon) return null;
    
    return (
      <span className={`flex items-center ${
        iconPosition === 'right' ? 'order-2' : 'order-1'
      }`}>
        {icon}
      </span>
    );
  };

  const renderContent = () => (
    <>
      {iconPosition === 'left' && renderIcon()}
      <span className={`${loading && !loadingText ? 'opacity-75' : ''} ${
        iconPosition === 'right' ? 'order-1' : 'order-2'
      }`}>
        {displayText}
      </span>
      {iconPosition === 'right' && renderIcon()}
    </>
  );

  return (
    <button
      className={`
        ${baseClasses} 
        ${variantClasses[variant]} 
        ${sizeClasses[size]} 
        ${fullWidth ? 'w-full' : ''} 
        ${isDisabled ? 'opacity-50 cursor-not-allowed' : 'hover:shadow-md active:shadow-sm'} 
        ${className}
      `}
      disabled={isDisabled}
      aria-busy={loading}
      {...props}
    >
      {renderContent()}
      
      {/* Ripple effect overlay for better feedback */}
      {!isDisabled && (
        <span className="absolute inset-0 opacity-0 hover:opacity-10 active:opacity-20 bg-current transition-opacity duration-150 pointer-events-none" />
      )}
    </button>
  );
};