import React from 'react';
import { SkeletonLoader, SkeletonGroup } from './SkeletonLoader';

interface CardSkeletonProps {
  variant?: 'simple' | 'detailed' | 'media' | 'stats';
  showHeader?: boolean;
  showFooter?: boolean;
  className?: string;
  animate?: boolean;
}

export const CardSkeleton: React.FC<CardSkeletonProps> = ({
  variant = 'simple',
  showHeader = true,
  showFooter = false,
  className = '',
  animate = true
}) => {
  const renderContent = () => {
    switch (variant) {
      case 'simple':
        return (
          <SkeletonGroup>
            <div className="space-y-3">
              <SkeletonLoader width="60%" height="1.5rem" variant="text" />
              <SkeletonLoader width="100%" height="1rem" variant="text" lines={2} />
            </div>
          </SkeletonGroup>
        );

      case 'detailed':
        return (
          <SkeletonGroup>
            <div className="space-y-4">
              <div className="flex items-center space-x-3">
                <SkeletonLoader variant="circular" width="3rem" height="3rem" />
                <div className="space-y-2 flex-1">
                  <SkeletonLoader width="70%" height="1.25rem" variant="text" />
                  <SkeletonLoader width="50%" height="1rem" variant="text" />
                </div>
              </div>
              <SkeletonLoader width="100%" height="1rem" variant="text" lines={3} />
              <div className="flex justify-between">
                <SkeletonLoader width="30%" height="0.875rem" variant="text" />
                <SkeletonLoader width="20%" height="0.875rem" variant="text" />
              </div>
            </div>
          </SkeletonGroup>
        );

      case 'media':
        return (
          <SkeletonGroup>
            <div className="space-y-4">
              <SkeletonLoader width="100%" height="12rem" variant="rectangular" />
              <div className="space-y-3">
                <SkeletonLoader width="80%" height="1.5rem" variant="text" />
                <SkeletonLoader width="100%" height="1rem" variant="text" lines={2} />
              </div>
            </div>
          </SkeletonGroup>
        );

      case 'stats':
        return (
          <SkeletonGroup>
            <div className="text-center space-y-4">
              <SkeletonLoader width="4rem" height="4rem" variant="circular" className="mx-auto" />
              <div className="space-y-2">
                <SkeletonLoader width="60%" height="2rem" variant="text" className="mx-auto" />
                <SkeletonLoader width="40%" height="1rem" variant="text" className="mx-auto" />
              </div>
              <div className="grid grid-cols-2 gap-4 pt-4">
                <div className="text-center space-y-1">
                  <SkeletonLoader width="3rem" height="1.5rem" variant="text" className="mx-auto" />
                  <SkeletonLoader width="4rem" height="0.875rem" variant="text" className="mx-auto" />
                </div>
                <div className="text-center space-y-1">
                  <SkeletonLoader width="3rem" height="1.5rem" variant="text" className="mx-auto" />
                  <SkeletonLoader width="4rem" height="0.875rem" variant="text" className="mx-auto" />
                </div>
              </div>
            </div>
          </SkeletonGroup>
        );

      default:
        return null;
    }
  };

  return (
    <div className={`card ${className}`}>
      {showHeader && (
        <div className="card-header">
          <SkeletonGroup>
            <div className="flex justify-between items-center">
              <SkeletonLoader width="40%" height="1.25rem" variant="text" />
              <SkeletonLoader width="2rem" height="2rem" variant="rounded" />
            </div>
          </SkeletonGroup>
        </div>
      )}
      
      <div className="card-body">
        {renderContent()}
      </div>
      
      {showFooter && (
        <div className="border-t border-gray-200 dark:border-gray-700 pt-4 mt-4">
          <SkeletonGroup>
            <div className="flex justify-between items-center">
              <SkeletonLoader width="30%" height="1rem" variant="text" />
              <div className="flex space-x-2">
                <SkeletonLoader width="4rem" height="2rem" variant="rounded" />
                <SkeletonLoader width="4rem" height="2rem" variant="rounded" />
              </div>
            </div>
          </SkeletonGroup>
        </div>
      )}
    </div>
  );
};

interface DashboardCardSkeletonProps {
  count?: number;
  layout?: 'grid' | 'list';
  className?: string;
}

export const DashboardCardSkeleton: React.FC<DashboardCardSkeletonProps> = ({
  count = 4,
  layout = 'grid',
  className = ''
}) => {
  const containerClass = layout === 'grid' 
    ? 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6'
    : 'space-y-4';

  return (
    <div className={`${containerClass} ${className}`}>
      {Array.from({ length: count }, (_, index) => (
        <CardSkeleton
          key={`dashboard-card-${index}`}
          variant="stats"
          showHeader={true}
        />
      ))}
    </div>
  );
};

interface StatsCardSkeletonProps {
  showTrend?: boolean;
  showChart?: boolean;
  className?: string;
}

export const StatsCardSkeleton: React.FC<StatsCardSkeletonProps> = ({
  showTrend = true,
  showChart = false,
  className = ''
}) => {
  return (
    <div className={`card ${className}`}>
      <SkeletonGroup>
        <div className="space-y-4">
          <div className="flex justify-between items-start">
            <div className="space-y-2">
              <SkeletonLoader width="6rem" height="1rem" variant="text" />
              <SkeletonLoader width="4rem" height="2rem" variant="text" />
            </div>
            <SkeletonLoader width="2rem" height="2rem" variant="circular" />
          </div>
          
          {showTrend && (
            <div className="flex items-center space-x-2">
              <SkeletonLoader width="1rem" height="1rem" variant="circular" />
              <SkeletonLoader width="4rem" height="0.875rem" variant="text" />
            </div>
          )}
          
          {showChart && (
            <div className="pt-2">
              <SkeletonLoader width="100%" height="4rem" variant="rectangular" />
            </div>
          )}
        </div>
      </SkeletonGroup>
    </div>
  );
};