import React, { useState, useRef, useEffect } from 'react';
import { SizeFilter, SizeFilterPreset } from '../types';
import { formatBytes } from '../utils/format';

interface SizeFilterControlsProps {
  filter: SizeFilter;
  onFilterChange: (filter: SizeFilter) => void;
  totalCount: number;
  filteredCount: number;
}

const PRESET_SIZES = {
  large: 500 * 1024 * 1024, // 500MB
  huge: 1024 * 1024 * 1024, // 1GB
};

const SizeFilterControls: React.FC<SizeFilterControlsProps> = ({
  filter,
  onFilterChange,
  totalCount,
  filteredCount,
}) => {
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [customMin, setCustomMin] = useState('');
  const [customMax, setCustomMax] = useState('');
  const [customUnit, setCustomUnit] = useState<'MB' | 'GB'>('MB');
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Close dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsDropdownOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Initialize custom values from current filter
  useEffect(() => {
    if (filter.preset === 'custom') {
      if (filter.minSize) {
        const mb = filter.minSize / (1024 * 1024);
        if (mb >= 1024) {
          setCustomMin((mb / 1024).toString());
          setCustomUnit('GB');
        } else {
          setCustomMin(mb.toString());
          setCustomUnit('MB');
        }
      }
      if (filter.maxSize) {
        const mb = filter.maxSize / (1024 * 1024);
        if (mb >= 1024) {
          setCustomMax((mb / 1024).toString());
          setCustomUnit('GB');
        } else {
          setCustomMax(mb.toString());
          setCustomUnit('MB');
        }
      }
    }
  }, [filter]);

  const handlePresetChange = (preset: SizeFilterPreset) => {
    if (preset === 'custom') {
      setIsDropdownOpen(true);
      return;
    }
    
    onFilterChange({ preset });
    setIsDropdownOpen(false);
  };

  const parseSize = (value: string, unit: 'MB' | 'GB'): number | undefined => {
    const num = parseFloat(value);
    if (isNaN(num) || num < 0) return undefined;
    
    const bytes = num * 1024 * 1024; // Convert to bytes from MB
    return unit === 'GB' ? bytes * 1024 : bytes;
  };

  const applyCustomFilter = () => {
    const minSize = customMin ? parseSize(customMin, customUnit) : undefined;
    const maxSize = customMax ? parseSize(customMax, customUnit) : undefined;
    
    if (minSize === undefined && maxSize === undefined) {
      onFilterChange({ preset: 'all' });
    } else {
      const label = [
        minSize ? `≥${customMin}${customUnit}` : '',
        maxSize ? `≤${customMax}${customUnit}` : '',
      ].filter(Boolean).join(' & ');
      
      onFilterChange({
        preset: 'custom',
        minSize,
        maxSize,
        customLabel: label,
      });
    }
    
    setIsDropdownOpen(false);
  };

  const clearFilter = () => {
    onFilterChange({ preset: 'all' });
    setCustomMin('');
    setCustomMax('');
    setIsDropdownOpen(false);
  };

  const getFilterLabel = () => {
    switch (filter.preset) {
      case 'all':
        return 'All sizes';
      case 'large':
        return `≥${formatBytes(PRESET_SIZES.large)}`;
      case 'huge':
        return `≥${formatBytes(PRESET_SIZES.huge)}`;
      case 'custom':
        return filter.customLabel || 'Custom';
      default:
        return 'Filter by size';
    }
  };

  const isFiltered = filter.preset !== 'all';

  return (
    <div className="relative" ref={dropdownRef}>
      <div className="flex items-center gap-2">
        <button
          onClick={() => setIsDropdownOpen(!isDropdownOpen)}
          className={`
            inline-flex items-center gap-2 px-3 py-2 text-sm font-medium border rounded-md
            focus:outline-none focus:ring-2 focus:ring-blue-500
            ${isFiltered 
              ? 'bg-blue-50 text-blue-700 border-blue-200 hover:bg-blue-100' 
              : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50'
            }
          `}
          aria-expanded={isDropdownOpen}
          aria-haspopup="true"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} 
              d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.707A1 1 0 013 7V4z" 
            />
          </svg>
          {getFilterLabel()}
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
        </button>

        {isFiltered && (
          <button
            onClick={clearFilter}
            className="p-1 text-gray-400 hover:text-gray-600 focus:outline-none focus:ring-2 focus:ring-blue-500 rounded"
            title="Clear filter"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        )}
      </div>

      {isDropdownOpen && (
        <div className="absolute z-50 mt-2 w-80 bg-white border border-gray-200 rounded-lg shadow-lg">
          <div className="p-4 space-y-4">
            <h3 className="text-sm font-semibold text-gray-900">Filter by Size</h3>
            
            {/* Preset filters */}
            <div className="space-y-2">
              <label className="text-xs font-medium text-gray-700 uppercase tracking-wider">
                Quick Filters
              </label>
              
              <div className="space-y-1">
                <button
                  onClick={() => handlePresetChange('all')}
                  className={`
                    w-full text-left px-3 py-2 text-sm rounded-md
                    ${filter.preset === 'all' 
                      ? 'bg-blue-50 text-blue-700 border border-blue-200' 
                      : 'hover:bg-gray-50'
                    }
                  `}
                >
                  All sizes
                </button>
                
                <button
                  onClick={() => handlePresetChange('large')}
                  className={`
                    w-full text-left px-3 py-2 text-sm rounded-md flex justify-between items-center
                    ${filter.preset === 'large' 
                      ? 'bg-blue-50 text-blue-700 border border-blue-200' 
                      : 'hover:bg-gray-50'
                    }
                  `}
                >
                  <span>Large files</span>
                  <span className="text-gray-500">≥{formatBytes(PRESET_SIZES.large)}</span>
                </button>
                
                <button
                  onClick={() => handlePresetChange('huge')}
                  className={`
                    w-full text-left px-3 py-2 text-sm rounded-md flex justify-between items-center
                    ${filter.preset === 'huge' 
                      ? 'bg-blue-50 text-blue-700 border border-blue-200' 
                      : 'hover:bg-gray-50'
                    }
                  `}
                >
                  <span>Huge files</span>
                  <span className="text-gray-500">≥{formatBytes(PRESET_SIZES.huge)}</span>
                </button>
              </div>
            </div>

            {/* Custom range */}
            <div className="space-y-3 pt-3 border-t border-gray-200">
              <label className="text-xs font-medium text-gray-700 uppercase tracking-wider">
                Custom Range
              </label>
              
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    placeholder="Min"
                    value={customMin}
                    onChange={(e) => setCustomMin(e.target.value)}
                    className="flex-1 px-3 py-2 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    min="0"
                    step="0.1"
                  />
                  <span className="text-sm text-gray-500">to</span>
                  <input
                    type="number"
                    placeholder="Max"
                    value={customMax}
                    onChange={(e) => setCustomMax(e.target.value)}
                    className="flex-1 px-3 py-2 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    min="0"
                    step="0.1"
                  />
                  <select
                    value={customUnit}
                    onChange={(e) => setCustomUnit(e.target.value as 'MB' | 'GB')}
                    className="px-3 py-2 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="MB">MB</option>
                    <option value="GB">GB</option>
                  </select>
                </div>
                
                <div className="flex justify-between items-center pt-2">
                  <span className="text-xs text-gray-500">
                    Leave empty for no limit
                  </span>
                  <button
                    onClick={applyCustomFilter}
                    className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    Apply
                  </button>
                </div>
              </div>
            </div>
          </div>
          
          {/* Results count */}
          {isFiltered && (
            <div className="px-4 py-3 bg-gray-50 border-t border-gray-200 rounded-b-lg">
              <div className="text-sm text-gray-600">
                Showing {filteredCount} of {totalCount} items
                {filteredCount !== totalCount && (
                  <span className="text-gray-500 ml-1">
                    ({Math.round((filteredCount / totalCount) * 100)}% of total)
                  </span>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default SizeFilterControls;