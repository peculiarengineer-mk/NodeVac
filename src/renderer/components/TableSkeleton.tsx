import React from 'react';
import { SkeletonLoader, SkeletonGroup } from './SkeletonLoader';

interface TableSkeletonProps {
  rows?: number;
  columns?: number;
  showHeader?: boolean;
  className?: string;
  variant?: 'default' | 'compact' | 'spacious';
}

export const TableSkeleton: React.FC<TableSkeletonProps> = ({
  rows = 5,
  columns = 4,
  showHeader = true,
  className = '',
  variant = 'default'
}) => {
  const rowHeights = {
    default: '3rem',
    compact: '2.25rem',
    spacious: '3.5rem'
  };

  const headerHeight = {
    default: '2.5rem',
    compact: '2rem',
    spacious: '3rem'
  };

  const getColumnWidths = (index: number, total: number): string => {
    // Create varied column widths for more realistic skeleton
    const patterns = ['15%', '25%', '30%', '20%', '25%', '35%', '15%'];
    return patterns[index % patterns.length] || '20%';
  };

  return (
    <div className={`table-container ${className}`}>
      <table className="table">
        {showHeader && (
          <thead>
            <tr>
              {Array.from({ length: columns }, (_, index) => (
                <th key={`header-${index}`} style={{ width: getColumnWidths(index, columns) }}>
                  <SkeletonLoader
                    width="80%"
                    height={headerHeight[variant]}
                    variant="text"
                  />
                </th>
              ))}
            </tr>
          </thead>
        )}
        <tbody>
          {Array.from({ length: rows }, (_, rowIndex) => (
            <tr key={`row-${rowIndex}`}>
              {Array.from({ length: columns }, (_, colIndex) => (
                <td key={`cell-${rowIndex}-${colIndex}`}>
                  <SkeletonGroup>
                    <SkeletonLoader
                      width={colIndex === 0 ? '90%' : '85%'}
                      height={rowHeights[variant]}
                      variant={colIndex === 0 ? 'text' : 'rectangular'}
                    />
                  </SkeletonGroup>
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

interface ListSkeletonProps {
  items?: number;
  showAvatar?: boolean;
  showActions?: boolean;
  variant?: 'simple' | 'detailed';
  className?: string;
}

export const ListSkeleton: React.FC<ListSkeletonProps> = ({
  items = 6,
  showAvatar = false,
  showActions = false,
  variant = 'simple',
  className = ''
}) => {
  return (
    <div className={`space-y-3 ${className}`}>
      {Array.from({ length: items }, (_, index) => (
        <div key={`list-item-${index}`} className="flex items-center justify-between p-4 bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700">
          <div className="flex items-center space-x-3 flex-1">
            {showAvatar && (
              <SkeletonLoader
                variant="circular"
                width="2.5rem"
                height="2.5rem"
              />
            )}
            <div className="flex-1 space-y-2">
              <SkeletonLoader
                width={variant === 'detailed' ? '60%' : '40%'}
                height="1.25rem"
                variant="text"
              />
              {variant === 'detailed' && (
                <>
                  <SkeletonLoader
                    width="80%"
                    height="1rem"
                    variant="text"
                  />
                  <SkeletonLoader
                    width="45%"
                    height="0.875rem"
                    variant="text"
                  />
                </>
              )}
            </div>
          </div>
          {showActions && (
            <div className="flex space-x-2">
              <SkeletonLoader
                width="2rem"
                height="2rem"
                variant="rounded"
              />
              <SkeletonLoader
                width="2rem"
                height="2rem"
                variant="rounded"
              />
            </div>
          )}
        </div>
      ))}
    </div>
  );
};

interface GridSkeletonProps {
  items?: number;
  columns?: number;
  aspectRatio?: 'square' | 'video' | 'portrait';
  showContent?: boolean;
  className?: string;
}

export const GridSkeleton: React.FC<GridSkeletonProps> = ({
  items = 8,
  columns = 4,
  aspectRatio = 'square',
  showContent = true,
  className = ''
}) => {
  const aspectRatios = {
    square: 'aspect-square',
    video: 'aspect-video',
    portrait: 'aspect-[3/4]'
  };

  return (
    <div className={`grid gap-4 ${className}`} style={{ gridTemplateColumns: `repeat(${columns}, 1fr)` }}>
      {Array.from({ length: items }, (_, index) => (
        <div key={`grid-item-${index}`} className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 overflow-hidden">
          <SkeletonLoader
            className={aspectRatios[aspectRatio]}
            variant="rectangular"
          />
          {showContent && (
            <div className="p-4 space-y-2">
              <SkeletonLoader
                width="75%"
                height="1.25rem"
                variant="text"
              />
              <SkeletonLoader
                width="100%"
                height="1rem"
                variant="text"
                lines={2}
              />
              <div className="flex justify-between items-center pt-2">
                <SkeletonLoader
                  width="30%"
                  height="0.875rem"
                  variant="text"
                />
                <SkeletonLoader
                  width="20%"
                  height="0.875rem"
                  variant="text"
                />
              </div>
            </div>
          )}
        </div>
      ))}
    </div>
  );
};