import React, { useState, useRef, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ChevronRightIcon, HomeIcon, EllipsisHorizontalIcon } from '@heroicons/react/24/outline';

interface BreadcrumbItem {
  label: string;
  path?: string;
  tooltip?: string;
}

interface BreadcrumbsProps {
  showPageTitle?: boolean;
  maxItems?: number;
}

export const Breadcrumbs: React.FC<BreadcrumbsProps> = ({ 
  showPageTitle = false,
  maxItems = 4 
}) => {
  const location = useLocation();
  const navigate = useNavigate();
  const [showDropdown, setShowDropdown] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  
  const getBreadcrumbs = (): BreadcrumbItem[] => {
    const paths = location.pathname.split('/').filter(Boolean);
    const breadcrumbs: BreadcrumbItem[] = [
      { label: 'Dashboard', path: '/dashboard', tooltip: 'Go to Dashboard' }
    ];
    
    let currentPath = '';
    paths.forEach((segment, index) => {
      currentPath += `/${segment}`;
      const isLast = index === paths.length - 1;
      
      // Convert segment to human readable label
      const label = segment
        .split('-')
        .map(word => word.charAt(0).toUpperCase() + word.slice(1))
        .join(' ');
      
      breadcrumbs.push({
        label,
        path: isLast ? undefined : currentPath,
        tooltip: isLast ? `Current page: ${label}` : `Navigate to ${label}`
      });
    });
    
    return breadcrumbs;
  };

  const breadcrumbs = getBreadcrumbs();
  const needsOverflow = breadcrumbs.length > maxItems;
  const visibleBreadcrumbs = needsOverflow 
    ? [breadcrumbs[0], ...breadcrumbs.slice(-2)] 
    : breadcrumbs;
  const hiddenBreadcrumbs = needsOverflow 
    ? breadcrumbs.slice(1, -2) 
    : [];

  // Get page title from current breadcrumb
  const pageTitle = breadcrumbs[breadcrumbs.length - 1]?.label || 'Dashboard';

  // Handle click outside dropdown
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setShowDropdown(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleBreadcrumbClick = (path: string) => {
    navigate(path);
    setShowDropdown(false);
  };

  return (
    <div className="breadcrumbs">
      <nav aria-label="Breadcrumb">
        <ol className="breadcrumb-list">
          {/* Home/First breadcrumb */}
          <li className="breadcrumb-item">
            <HomeIcon className="breadcrumb-icon" />
            <Link 
              to={visibleBreadcrumbs[0].path || '/dashboard'} 
              className="breadcrumb-link"
              title={visibleBreadcrumbs[0].tooltip}
            >
              {visibleBreadcrumbs[0].label}
            </Link>
            {(visibleBreadcrumbs.length > 1 || needsOverflow) && (
              <ChevronRightIcon className="breadcrumb-separator" />
            )}
          </li>

          {/* Overflow dropdown if needed */}
          {needsOverflow && hiddenBreadcrumbs.length > 0 && (
            <li className="breadcrumb-item">
              <div className="breadcrumb-overflow" ref={dropdownRef}>
                <button
                  className="breadcrumb-dropdown-toggle"
                  onClick={() => setShowDropdown(!showDropdown)}
                  aria-label="Show more breadcrumbs"
                  title={`Show ${hiddenBreadcrumbs.length} more items`}
                >
                  <EllipsisHorizontalIcon className="w-3 h-3" />
                </button>
                
                {showDropdown && (
                  <div className="breadcrumb-dropdown">
                    {hiddenBreadcrumbs.map((item, index) => (
                      <button
                        key={index}
                        className="breadcrumb-dropdown-item"
                        onClick={() => item.path && handleBreadcrumbClick(item.path)}
                        disabled={!item.path}
                        title={item.tooltip}
                      >
                        {item.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>
              <ChevronRightIcon className="breadcrumb-separator" />
            </li>
          )}

          {/* Remaining visible breadcrumbs */}
          {visibleBreadcrumbs.slice(1).map((item, index) => (
            <li key={index + 1} className="breadcrumb-item">
              {item.path ? (
                <Link 
                  to={item.path} 
                  className="breadcrumb-link"
                  title={item.tooltip}
                >
                  {item.label}
                  <span className="breadcrumb-tooltip">{item.tooltip}</span>
                </Link>
              ) : (
                <span className="breadcrumb-current" title={item.tooltip}>
                  {item.label}
                </span>
              )}
              
              {index < visibleBreadcrumbs.slice(1).length - 1 && (
                <ChevronRightIcon className="breadcrumb-separator" />
              )}
            </li>
          ))}
        </ol>
      </nav>
      
      {/* Optional page title */}
      {showPageTitle && (
        <h1 className="page-title">{pageTitle}</h1>
      )}
    </div>
  );
};