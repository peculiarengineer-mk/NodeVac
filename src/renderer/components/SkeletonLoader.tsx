import React from 'react';

interface SkeletonLoaderProps {
  width?: string | number;
  height?: string | number;
  className?: string;
  variant?: 'rectangular' | 'rounded' | 'circular' | 'text';
  animate?: boolean;
  lines?: number; // For text variant
}

export const SkeletonLoader: React.FC<SkeletonLoaderProps> = ({
  width = '100%',
  height = '1rem',
  className = '',
  variant = 'rectangular',
  animate = true,
  lines = 1
}) => {
  const baseClasses = 'bg-gray-200 dark:bg-gray-700';
  
  const variantClasses = {
    rectangular: 'rounded-sm',
    rounded: 'rounded-md',
    circular: 'rounded-full',
    text: 'rounded-sm'
  };

  const animationClasses = animate 
    ? 'animate-pulse relative overflow-hidden before:absolute before:inset-0 before:-translate-x-full before:bg-gradient-to-r before:from-transparent before:via-white/20 before:to-transparent before:animate-shimmer' 
    : '';

  const skeletonStyle = {
    width: typeof width === 'number' ? `${width}px` : width,
    height: typeof height === 'number' ? `${height}px` : height,
  };

  if (variant === 'text' && lines > 1) {
    return (
      <div className={`space-y-2 ${className}`}>
        {Array.from({ length: lines }, (_, index) => (
          <div
            key={index}
            className={`${baseClasses} ${variantClasses[variant]} ${animationClasses}`}
            style={{
              ...skeletonStyle,
              width: index === lines - 1 ? '75%' : width, // Last line is shorter
            }}
          />
        ))}
      </div>
    );
  }

  return (
    <div
      className={`${baseClasses} ${variantClasses[variant]} ${animationClasses} ${className}`}
      style={skeletonStyle}
    />
  );
};

interface SkeletonGroupProps {
  children: React.ReactNode;
  className?: string;
}

export const SkeletonGroup: React.FC<SkeletonGroupProps> = ({ children, className = '' }) => {
  return (
    <div className={`animate-pulse ${className}`}>
      {children}
    </div>
  );
};

// Predefined skeleton patterns for common use cases
export const SkeletonText: React.FC<Omit<SkeletonLoaderProps, 'variant'>> = (props) => (
  <SkeletonLoader variant="text" height="1rem" {...props} />
);

export const SkeletonAvatar: React.FC<{ size?: 'sm' | 'md' | 'lg' }> = ({ size = 'md' }) => {
  const sizes = {
    sm: '2rem',
    md: '2.5rem',
    lg: '3rem'
  };
  
  return (
    <SkeletonLoader 
      variant="circular" 
      width={sizes[size]} 
      height={sizes[size]} 
    />
  );
};

export const SkeletonButton: React.FC<{ size?: 'sm' | 'md' | 'lg' }> = ({ size = 'md' }) => {
  const dimensions = {
    sm: { width: '4rem', height: '1.75rem' },
    md: { width: '5rem', height: '2.25rem' },
    lg: { width: '6rem', height: '2.75rem' }
  };
  
  return (
    <SkeletonLoader 
      variant="rounded" 
      width={dimensions[size].width}
      height={dimensions[size].height}
    />
  );
};