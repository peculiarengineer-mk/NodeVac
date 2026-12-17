import React from 'react';

interface EmptyStateProps {
  icon?: React.ReactNode;
  title: string;
  description?: string;
  actions?: React.ReactNode;
  illustration?: 'search' | 'folder' | 'document' | 'database' | 'trash' | 'settings' | 'custom';
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

// SVG Illustrations
const illustrations = {
  search: (
    <svg viewBox="0 0 200 200" className="w-full h-full text-gray-300 dark:text-gray-600">
      <circle cx="80" cy="80" r="40" fill="currentColor" opacity="0.2"/>
      <circle cx="80" cy="80" r="35" fill="none" stroke="currentColor" strokeWidth="3"/>
      <path d="m110 110 20 20" stroke="currentColor" strokeWidth="3" strokeLinecap="round"/>
      <circle cx="160" cy="160" r="8" fill="currentColor" opacity="0.4"/>
      <path d="M40 40 h80 v80 h-80 z" fill="none" stroke="currentColor" strokeWidth="2" strokeDasharray="4,4" opacity="0.3"/>
    </svg>
  ),
  folder: (
    <svg viewBox="0 0 200 200" className="w-full h-full text-gray-300 dark:text-gray-600">
      <path d="M40 60 h120 v100 h-120 z" fill="currentColor" opacity="0.2"/>
      <path d="M40 60 h120 v100 h-120 z" fill="none" stroke="currentColor" strokeWidth="2"/>
      <path d="M40 60 h30 l10 -15 h40 v15" fill="currentColor" opacity="0.3"/>
      <path d="M40 60 h30 l10 -15 h40 v15" fill="none" stroke="currentColor" strokeWidth="2"/>
      <circle cx="100" cy="110" r="4" fill="currentColor" opacity="0.4"/>
      <circle cx="80" cy="130" r="3" fill="currentColor" opacity="0.3"/>
      <circle cx="120" cy="135" r="3" fill="currentColor" opacity="0.3"/>
    </svg>
  ),
  document: (
    <svg viewBox="0 0 200 200" className="w-full h-full text-gray-300 dark:text-gray-600">
      <path d="M60 40 h80 l20 20 v120 h-100 z" fill="currentColor" opacity="0.2"/>
      <path d="M60 40 h80 l20 20 v120 h-100 z" fill="none" stroke="currentColor" strokeWidth="2"/>
      <path d="M140 40 v20 h20" fill="none" stroke="currentColor" strokeWidth="2"/>
      <line x1="80" y1="80" x2="140" y2="80" stroke="currentColor" strokeWidth="2" opacity="0.4"/>
      <line x1="80" y1="100" x2="120" y2="100" stroke="currentColor" strokeWidth="2" opacity="0.3"/>
      <line x1="80" y1="120" x2="140" y2="120" stroke="currentColor" strokeWidth="2" opacity="0.4"/>
      <line x1="80" y1="140" x2="110" y2="140" stroke="currentColor" strokeWidth="2" opacity="0.3"/>
    </svg>
  ),
  database: (
    <svg viewBox="0 0 200 200" className="w-full h-full text-gray-300 dark:text-gray-600">
      <ellipse cx="100" cy="60" rx="50" ry="15" fill="currentColor" opacity="0.2"/>
      <ellipse cx="100" cy="60" rx="50" ry="15" fill="none" stroke="currentColor" strokeWidth="2"/>
      <path d="M50 60 v80 c0 8 22 15 50 15 s50 -7 50 -15 v-80" fill="currentColor" opacity="0.1"/>
      <path d="M50 60 v80 c0 8 22 15 50 15 s50 -7 50 -15 v-80" fill="none" stroke="currentColor" strokeWidth="2"/>
      <ellipse cx="100" cy="100" rx="50" ry="15" fill="none" stroke="currentColor" strokeWidth="2" opacity="0.5"/>
      <ellipse cx="100" cy="140" rx="50" ry="15" fill="none" stroke="currentColor" strokeWidth="2" opacity="0.3"/>
    </svg>
  ),
  trash: (
    <svg viewBox="0 0 200 200" className="w-full h-full text-gray-300 dark:text-gray-600">
      <path d="M70 70 h60 v90 c0 8 -4 12 -12 12 h-36 c-8 0 -12 -4 -12 -12 z" fill="currentColor" opacity="0.2"/>
      <path d="M70 70 h60 v90 c0 8 -4 12 -12 12 h-36 c-8 0 -12 -4 -12 -12 z" fill="none" stroke="currentColor" strokeWidth="2"/>
      <path d="M60 70 h80" stroke="currentColor" strokeWidth="3"/>
      <path d="M85 60 h30 v10 h-30 z" fill="currentColor" opacity="0.3"/>
      <path d="M85 60 h30 v10 h-30 z" fill="none" stroke="currentColor" strokeWidth="2"/>
      <line x1="85" y1="90" x2="85" y2="140" stroke="currentColor" strokeWidth="2" opacity="0.4"/>
      <line x1="100" y1="90" x2="100" y2="140" stroke="currentColor" strokeWidth="2" opacity="0.4"/>
      <line x1="115" y1="90" x2="115" y2="140" stroke="currentColor" strokeWidth="2" opacity="0.4"/>
    </svg>
  ),
  settings: (
    <svg viewBox="0 0 200 200" className="w-full h-full text-gray-300 dark:text-gray-600">
      <circle cx="100" cy="100" r="20" fill="currentColor" opacity="0.2"/>
      <circle cx="100" cy="100" r="20" fill="none" stroke="currentColor" strokeWidth="2"/>
      <circle cx="100" cy="100" r="8" fill="currentColor" opacity="0.4"/>
      <g stroke="currentColor" strokeWidth="3" opacity="0.3">
        <line x1="100" y1="50" x2="100" y2="70"/>
        <line x1="100" y1="130" x2="100" y2="150"/>
        <line x1="150" y1="100" x2="130" y2="100"/>
        <line x1="70" y1="100" x2="50" y2="100"/>
        <line x1="135" y1="65" x2="121" y2="79"/>
        <line x1="79" y1="121" x2="65" y2="135"/>
        <line x1="135" y1="135" x2="121" y2="121"/>
        <line x1="79" y1="79" x2="65" y2="65"/>
      </g>
    </svg>
  ),
  custom: null
};

const EmptyStateIcon: React.FC<{ 
  illustration?: keyof typeof illustrations; 
  icon?: React.ReactNode; 
  size: 'sm' | 'md' | 'lg' 
}> = ({ illustration, icon, size }) => {
  const sizes = {
    sm: 'w-16 h-16',
    md: 'w-24 h-24', 
    lg: 'w-32 h-32'
  };

  if (icon) {
    return (
      <div className={`${sizes[size]} flex items-center justify-center text-gray-400 dark:text-gray-500`}>
        {icon}
      </div>
    );
  }

  if (illustration && illustrations[illustration]) {
    return (
      <div className={`${sizes[size]} mx-auto mb-6`}>
        {illustrations[illustration]}
      </div>
    );
  }

  // Default fallback icon
  return (
    <div className={`${sizes[size]} flex items-center justify-center text-gray-400 dark:text-gray-500`}>
      <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" className="w-full h-full">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4" />
      </svg>
    </div>
  );
};

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon,
  title,
  description,
  actions,
  illustration = 'custom',
  size = 'md',
  className = ''
}) => {
  const containerSizes = {
    sm: 'py-8 px-4',
    md: 'py-12 px-6',
    lg: 'py-16 px-8'
  };

  const textSizes = {
    sm: { title: 'text-lg', description: 'text-sm' },
    md: { title: 'text-xl', description: 'text-base' },
    lg: { title: 'text-2xl', description: 'text-lg' }
  };

  return (
    <div className={`
      flex flex-col items-center justify-center text-center
      ${containerSizes[size]}
      ${className}
    `}>
      <EmptyStateIcon 
        illustration={illustration} 
        icon={icon} 
        size={size}
      />
      
      <h3 className={`
        ${textSizes[size].title} 
        font-semibold text-[var(--color-text)] mb-2
      `}>
        {title}
      </h3>
      
      {description && (
        <p className={`
          ${textSizes[size].description}
          text-[var(--color-text-tertiary)] mb-6 max-w-md leading-relaxed
        `}>
          {description}
        </p>
      )}
      
      {actions && (
        <div className="flex flex-col sm:flex-row gap-3 items-center">
          {actions}
        </div>
      )}
    </div>
  );
};

// Predefined empty state variants for common use cases
interface QuickEmptyStateProps {
  title: string;
  description?: string;
  actionText?: string;
  onAction?: () => void;
  className?: string;
}

export const NoResultsEmptyState: React.FC<QuickEmptyStateProps> = ({
  title = "No results found",
  description = "Try adjusting your search criteria or filters",
  actionText = "Clear filters",
  onAction,
  className = ''
}) => (
  <EmptyState
    illustration="search"
    title={title}
    description={description}
    actions={onAction && actionText && (
      <button
        onClick={onAction}
        className="btn btn-primary"
      >
        {actionText}
      </button>
    )}
    className={className}
  />
);

export const NoDataEmptyState: React.FC<QuickEmptyStateProps> = ({
  title = "No data available",
  description = "There's nothing to show here yet",
  actionText = "Get started",
  onAction,
  className = ''
}) => (
  <EmptyState
    illustration="database"
    title={title}
    description={description}
    actions={onAction && actionText && (
      <button
        onClick={onAction}
        className="btn btn-primary"
      >
        {actionText}
      </button>
    )}
    className={className}
  />
);

export const ErrorEmptyState: React.FC<QuickEmptyStateProps & { onRetry?: () => void }> = ({
  title = "Something went wrong",
  description = "We encountered an error while loading your data",
  actionText = "Try again",
  onAction,
  onRetry,
  className = ''
}) => (
  <EmptyState
    icon={
      <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" className="w-full h-full">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.732-.833-2.464 0L4.35 16.5c-.77.833.192 2.5 1.732 2.5z" />
      </svg>
    }
    title={title}
    description={description}
    actions={
      <div className="flex gap-3">
        {onRetry && (
          <button onClick={onRetry} className="btn btn-primary">
            {actionText}
          </button>
        )}
        {onAction && (
          <button onClick={onAction} className="btn btn-secondary">
            Go back
          </button>
        )}
      </div>
    }
    className={className}
  />
);