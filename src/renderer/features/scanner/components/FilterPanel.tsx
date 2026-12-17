import React from 'react';
import { FilterOptions } from '../types';

interface FilterPanelProps {
  filters: FilterOptions;
  onChange: (filters: FilterOptions) => void;
  resultCount: number;
  totalCount: number;
}

export const FilterPanel: React.FC<FilterPanelProps> = ({ 
  filters, 
  onChange, 
  resultCount, 
  totalCount 
}) => {
  const handleChange = (key: keyof FilterOptions, value: any) => {
    onChange({ ...filters, [key]: value });
  };

  const clearFilters = () => {
    onChange({});
  };

  const hasActiveFilters = Object.keys(filters).some(key => {
    const value = filters[key as keyof FilterOptions];
    return value !== undefined && value !== '' && value !== false;
  });

  return (
    <div className="p-4 border-t border-gray-200 dark:border-gray-700">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-semibold text-gray-900 dark:text-white">
          Filters
        </h3>
        {hasActiveFilters && (
          <button
            onClick={clearFilters}
            className="text-xs text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300"
          >
            Clear all
          </button>
        )}
      </div>

      <div className="text-xs text-gray-600 dark:text-gray-400 mb-3">
        Showing {resultCount} of {totalCount} items
      </div>

      <div className="space-y-3">
        <div>
          <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
            File Extensions
          </label>
          <input
            type="text"
            value={filters.extensions?.join(', ') || ''}
            onChange={(e) => handleChange('extensions', e.target.value.split(',').map(s => s.trim()).filter(Boolean))}
            placeholder="e.g., js, ts, jsx"
            className="w-full px-2 py-1 text-sm border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
            Min Size (bytes)
          </label>
          <input
            type="number"
            value={filters.minSize || ''}
            onChange={(e) => handleChange('minSize', e.target.value ? parseInt(e.target.value) : undefined)}
            placeholder="0"
            className="w-full px-2 py-1 text-sm border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
            Max Size (bytes)
          </label>
          <input
            type="number"
            value={filters.maxSize || ''}
            onChange={(e) => handleChange('maxSize', e.target.value ? parseInt(e.target.value) : undefined)}
            placeholder="No limit"
            className="w-full px-2 py-1 text-sm border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
            Name Pattern (regex)
          </label>
          <input
            type="text"
            value={filters.namePattern?.source || ''}
            onChange={(e) => {
              try {
                handleChange('namePattern', e.target.value ? new RegExp(e.target.value) : undefined);
              } catch {}
            }}
            placeholder="e.g., test.*\.js"
            className="w-full px-2 py-1 text-sm border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
          />
        </div>

        <div className="space-y-2">
          <label className="flex items-center">
            <input
              type="checkbox"
              checked={filters.excludeHidden || false}
              onChange={(e) => handleChange('excludeHidden', e.target.checked)}
              className="mr-2"
            />
            <span className="text-xs text-gray-700 dark:text-gray-300">Exclude hidden files</span>
          </label>

          <label className="flex items-center">
            <input
              type="checkbox"
              checked={filters.excludeEmpty || false}
              onChange={(e) => handleChange('excludeEmpty', e.target.checked)}
              className="mr-2"
            />
            <span className="text-xs text-gray-700 dark:text-gray-300">Exclude empty files</span>
          </label>
        </div>
      </div>
    </div>
  );
};