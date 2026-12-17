import React, { useState, useRef, useEffect } from 'react';

interface TooltipProps {
  content: string;
  children: React.ReactNode;
  position?: 'top' | 'bottom' | 'left' | 'right';
  delay?: number;
  className?: string;
}

const Tooltip: React.FC<TooltipProps> = ({
  content,
  children,
  position = 'top',
  delay = 500,
  className = ''
}) => {
  const [isVisible, setIsVisible] = useState(false);
  const [actualPosition, setActualPosition] = useState(position);
  const timeoutRef = useRef<NodeJS.Timeout>();
  const tooltipRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, []);

  const showTooltip = () => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }
    
    timeoutRef.current = setTimeout(() => {
      setIsVisible(true);
      
      // Check if tooltip would go off-screen and adjust position
      if (tooltipRef.current && containerRef.current) {
        const tooltipRect = tooltipRef.current.getBoundingClientRect();
        const containerRect = containerRef.current.getBoundingClientRect();
        const viewportWidth = window.innerWidth;
        const viewportHeight = window.innerHeight;
        
        let newPosition = position;
        
        // Special handling for sidebar collapsed state
        const sidebar = document.querySelector('.sidebar.collapsed');
        if (sidebar && position === 'right') {
          newPosition = 'right'; // Force right position for collapsed sidebar
        } else {
          if (position === 'top' && containerRect.top - tooltipRect.height < 0) {
            newPosition = 'bottom';
          } else if (position === 'bottom' && containerRect.bottom + tooltipRect.height > viewportHeight) {
            newPosition = 'top';
          } else if (position === 'left' && containerRect.left - tooltipRect.width < 0) {
            newPosition = 'right';
          } else if (position === 'right' && containerRect.right + tooltipRect.width > viewportWidth) {
            newPosition = 'left';
          }
        }
        
        setActualPosition(newPosition);
      }
    }, delay);
  };

  const hideTooltip = () => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }
    setIsVisible(false);
  };

  const getTooltipClasses = () => {
    const baseClasses = 'absolute z-50 px-3 py-2 text-sm font-medium text-white bg-gray-900 dark:bg-gray-800 rounded-lg shadow-xl pointer-events-none max-w-xs';
    
    const positionClasses = {
      top: 'bottom-full left-1/2 transform -translate-x-1/2 mb-3',
      bottom: 'top-full left-1/2 transform -translate-x-1/2 mt-3',
      left: 'right-full top-1/2 transform -translate-y-1/2 mr-3',
      right: 'left-full top-1/2 transform -translate-y-1/2 ml-3'
    };
    
    const arrowClasses = {
      top: 'after:absolute after:top-full after:left-1/2 after:transform after:-translate-x-1/2 after:border-4 after:border-transparent after:border-t-gray-900 dark:after:border-t-gray-800',
      bottom: 'after:absolute after:bottom-full after:left-1/2 after:transform after:-translate-x-1/2 after:border-4 after:border-transparent after:border-b-gray-900 dark:after:border-b-gray-800',
      left: 'after:absolute after:left-full after:top-1/2 after:transform after:-translate-y-1/2 after:border-4 after:border-transparent after:border-l-gray-900 dark:after:border-l-gray-800',
      right: 'after:absolute after:right-full after:top-1/2 after:transform after:-translate-y-1/2 after:border-4 after:border-transparent after:border-r-gray-900 dark:after:border-r-gray-800'
    };
    
    return `${baseClasses} ${positionClasses[actualPosition]} ${arrowClasses[actualPosition]} ${className}`;
  };

  // Handle keyboard events for better accessibility
  const handleKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === 'Escape' && isVisible) {
      hideTooltip();
    }
  };

  return (
    <div
      ref={containerRef}
      className="relative inline-block"
      onMouseEnter={showTooltip}
      onMouseLeave={hideTooltip}
      onFocus={showTooltip}
      onBlur={hideTooltip}
      onKeyDown={handleKeyDown}
    >
      {children}
      {isVisible && (
        <div
          ref={tooltipRef}
          className={getTooltipClasses()}
          role="tooltip"
          aria-hidden="false"
        >
          {content}
        </div>
      )}
    </div>
  );
};

export default Tooltip;