import React, { useState, useRef, useEffect } from 'react';
import { NodeModulesEntry, SizeFilter } from '../types';
import { formatBytes } from '../utils/format';

interface SelectionAction {
  key: string;
  label: string;
  icon: React.ReactNode;
  action: (paths: string[]) => void;
  variant?: 'default' | 'danger' | 'primary';
  shortcut?: string;
}

interface EnhancedSelectionToolbarProps {
  entries: NodeModulesEntry[];
  selectedPaths: Set<string>;
  sizeFilter: SizeFilter;
  isFloating?: boolean;
  onSelectAll: () => void;
  onClearSelection: () => void;
  onInvertSelection: () => void;
  onSelectByThreshold: (threshold: number) => void;
  onSelectSimilar: (type: 'project' | 'size') => void;
  onDelete: () => void;
  onExport?: () => void;
  onIgnore?: () => void;
  customActions?: SelectionAction[];
}

const EnhancedSelectionToolbar: React.FC<EnhancedSelectionToolbarProps> = ({
  entries,
  selectedPaths,
  sizeFilter,
  isFloating = false,
  onSelectAll,
  onClearSelection,
  onInvertSelection,
  onSelectByThreshold,
  onSelectSimilar,
  onDelete,
  onExport,
  onIgnore,
  customActions = [],
}) => {
  const [isAdvancedOpen, setIsAdvancedOpen] = useState(false);
  const [bulkActionsOpen, setBulkActionsOpen] = useState(false);
  const toolbarRef = useRef<HTMLDivElement>(null);
  const advancedRef = useRef<HTMLDivElement>(null);

  // Close dropdowns on outside click
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (advancedRef.current && !advancedRef.current.contains(event.target as Node)) {
        setIsAdvancedOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const selectedSize = entries
    .filter(entry => selectedPaths.has(entry.path))
    .reduce((sum, entry) => sum + entry.sizeBytes, 0);

  const oldCount = entries.filter(e => e.ageDays > 30).length;
  const recentCount = entries.filter(e => e.ageDays <= 7).length;
  const hugeCount = entries.filter(e => e.isHuge).length;
  const mediumCount = entries.filter(e => e.isMedium).length;

  // Threshold options (in bytes)
  const thresholds = [
    { label: '100MB', value: 100 * 1024 * 1024 },
    { label: '500MB', value: 500 * 1024 * 1024 },
    { label: '1GB', value: 1024 * 1024 * 1024 },
    { label: '2GB', value: 2 * 1024 * 1024 * 1024 },
  ];

  const defaultActions: SelectionAction[] = [
    {
      key: 'delete',
      label: 'Free Up Space',
      icon: (
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} 
            d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" 
          />
        </svg>
      ),
      action: onDelete,
      variant: 'danger',
    },
    ...(onExport ? [{
      key: 'export',
      label: 'Export List',
      icon: (
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} 
            d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" 
          />
        </svg>
      ),
      action: onExport,
      variant: 'default' as const,
    }] : []),
    ...(onIgnore ? [{
      key: 'ignore',
      label: 'Add to Ignore List',
      icon: (
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} 
            d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.878 9.878L3 3m6.878 6.878L21 21" 
          />
        </svg>
      ),
      action: onIgnore,
      variant: 'default' as const,
    }] : []),
    ...customActions,
  ];

  const baseClasses = `
    bg-white border border-gray-200 rounded-lg shadow-lg transition-all duration-300
    ${isFloating 
      ? 'fixed bottom-6 left-1/2 transform -translate-x-1/2 z-50 max-w-4xl mx-4' 
      : 'w-full mb-6'
    }
  `;

  const hasSelection = selectedPaths.size > 0;

  return (
    <div 
      ref={toolbarRef}
      className={`${baseClasses} ${hasSelection ? 'translate-y-0 opacity-100' : isFloating ? 'translate-y-full opacity-0 pointer-events-none' : ''}`}
    >
      <div className="p-4">
        {/* Main toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          {/* Selection Controls */}
          <div className="flex flex-wrap items-center gap-2">
            {/* Quick select buttons */}
            <div className="flex items-center gap-1 border border-gray-200 rounded-md p-1">
              <button
                onClick={onSelectAll}
                className="px-3 py-1 text-sm font-medium text-gray-700 hover:bg-gray-100 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                title="Select All (Ctrl+A)"
              >
                All
              </button>
              
              <div className="w-px h-4 bg-gray-300" />
              
              <button
                onClick={onInvertSelection}
                className="px-3 py-1 text-sm font-medium text-gray-700 hover:bg-gray-100 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                title="Invert Selection (Ctrl+Shift+A)"
              >
                Invert
              </button>
              
              <div className="w-px h-4 bg-gray-300" />
              
              <button
                onClick={onClearSelection}
                disabled={!hasSelection}
                className="px-3 py-1 text-sm font-medium text-gray-700 hover:bg-gray-100 rounded focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
                title="Clear Selection (Escape)"
              >
                Clear
              </button>
            </div>

            {/* Smart selection dropdown */}
            <div className="relative" ref={advancedRef}>
              <button
                onClick={() => setIsAdvancedOpen(!isAdvancedOpen)}
                className="inline-flex items-center gap-2 px-3 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} 
                    d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 100-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 100-4m0 4v2m0-6V4" 
                  />
                </svg>
                Smart Select
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
              </button>

              {isAdvancedOpen && (
                <div className="absolute z-50 mt-2 w-80 bg-white border border-gray-200 rounded-lg shadow-lg">
                  <div className="p-4 space-y-4">
                    {/* By age */}
                    <div>
                      <h3 className="text-xs font-semibold text-gray-700 uppercase tracking-wider mb-2">
                        By Age
                      </h3>
                      <div className="flex flex-wrap gap-2">
                        <button
                          onClick={() => {
                            // Select old items (>30 days)
                            entries.filter(e => e.ageDays > 30).forEach(e => {
                              if (!selectedPaths.has(e.path)) {
                                // This would need to be handled by parent
                                console.log('Select old:', e.path);
                              }
                            });
                          }}
                          disabled={oldCount === 0}
                          className="px-3 py-1 text-sm bg-yellow-50 text-yellow-700 border border-yellow-200 rounded-md hover:bg-yellow-100 disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          Old ({oldCount})
                        </button>
                        
                        <button
                          onClick={() => {
                            // Select except recent (exclude items ≤7 days)
                            entries.filter(e => e.ageDays > 7).forEach(e => {
                              if (!selectedPaths.has(e.path)) {
                                console.log('Select except recent:', e.path);
                              }
                            });
                          }}
                          disabled={entries.length - recentCount === 0}
                          className="px-3 py-1 text-sm bg-blue-50 text-blue-700 border border-blue-200 rounded-md hover:bg-blue-100 disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          Except Recent ({entries.length - recentCount})
                        </button>
                      </div>
                    </div>

                    {/* By size */}
                    <div>
                      <h3 className="text-xs font-semibold text-gray-700 uppercase tracking-wider mb-2">
                        By Size
                      </h3>
                      <div className="flex flex-wrap gap-2">
                        <button
                          onClick={() => {
                            entries.filter(e => e.isHuge).forEach(e => {
                              if (!selectedPaths.has(e.path)) {
                                console.log('Select huge:', e.path);
                              }
                            });
                          }}
                          disabled={hugeCount === 0}
                          className="px-3 py-1 text-sm bg-red-50 text-red-700 border border-red-200 rounded-md hover:bg-red-100 disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          Huge ({hugeCount})
                        </button>
                        
                        <button
                          onClick={() => {
                            entries.filter(e => e.isMedium).forEach(e => {
                              if (!selectedPaths.has(e.path)) {
                                console.log('Select medium:', e.path);
                              }
                            });
                          }}
                          disabled={mediumCount === 0}
                          className="px-3 py-1 text-sm bg-orange-50 text-orange-700 border border-orange-200 rounded-md hover:bg-orange-100 disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          Medium ({mediumCount})
                        </button>
                      </div>
                    </div>

                    {/* By threshold */}
                    <div>
                      <h3 className="text-xs font-semibold text-gray-700 uppercase tracking-wider mb-2">
                        By Threshold
                      </h3>
                      <div className="grid grid-cols-2 gap-2">
                        {thresholds.map(({ label, value }) => {
                          const count = entries.filter(e => e.sizeBytes >= value).length;
                          return (
                            <button
                              key={label}
                              onClick={() => onSelectByThreshold(value)}
                              disabled={count === 0}
                              className="px-3 py-2 text-sm text-gray-700 border border-gray-200 rounded-md hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                              ≥{label} ({count})
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Similar items */}
                    {hasSelection && (
                      <div>
                        <h3 className="text-xs font-semibold text-gray-700 uppercase tracking-wider mb-2">
                          Select Similar
                        </h3>
                        <div className="flex gap-2">
                          <button
                            onClick={() => onSelectSimilar('project')}
                            className="px-3 py-1 text-sm bg-purple-50 text-purple-700 border border-purple-200 rounded-md hover:bg-purple-100"
                          >
                            Same Project
                          </button>
                          <button
                            onClick={() => onSelectSimilar('size')}
                            className="px-3 py-1 text-sm bg-indigo-50 text-indigo-700 border border-indigo-200 rounded-md hover:bg-indigo-100"
                          >
                            Similar Size
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Selection Info & Actions */}
          {hasSelection && (
            <div className="flex items-center gap-4">
              {/* Selection count */}
              <div className="text-sm">
                <span className="font-semibold text-gray-900">
                  {selectedPaths.size.toLocaleString()}
                </span>
                <span className="text-gray-500 ml-1">
                  of {entries.length.toLocaleString()} selected
                </span>
                <div className="text-lg font-bold text-blue-600">
                  {formatBytes(selectedSize)}
                </div>
              </div>

              {/* Bulk actions */}
              <div className="flex items-center gap-2">
                {defaultActions.map((action) => (
                  <button
                    key={action.key}
                    onClick={() => action.action(Array.from(selectedPaths))}
                    className={`
                      inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-md 
                      focus:outline-none focus:ring-2 focus:ring-offset-2 transition-colors
                      ${action.variant === 'danger' 
                        ? 'bg-red-600 text-white hover:bg-red-700 focus:ring-red-500' 
                        : action.variant === 'primary'
                        ? 'bg-blue-600 text-white hover:bg-blue-700 focus:ring-blue-500'
                        : 'bg-white text-gray-700 border border-gray-300 hover:bg-gray-50 focus:ring-blue-500'
                      }
                    `}
                    title={action.shortcut}
                  >
                    {action.icon}
                    {action.label}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Summary bar */}
        {entries.length > 0 && (
          <div className="mt-4 pt-4 border-t border-gray-200">
            <div className="flex justify-between items-center text-sm">
              <div className="text-gray-500">
                Total: {entries.length.toLocaleString()} folders
                {sizeFilter.preset !== 'all' && (
                  <span className="ml-2 px-2 py-1 bg-blue-50 text-blue-700 rounded text-xs">
                    Filtered
                  </span>
                )}
              </div>
              <div className="font-semibold text-gray-900">
                {formatBytes(entries.reduce((sum, e) => sum + e.sizeBytes, 0))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default EnhancedSelectionToolbar;