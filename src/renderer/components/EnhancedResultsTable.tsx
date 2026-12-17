import React, { useState, useCallback, useRef, useMemo } from 'react';
import { NodeModulesEntry, SortColumn, ExpandedRowData } from '../types';
import { formatBytes } from '../utils/format';

// Import the enhanced components
import { useTableState } from '../hooks/useTableState';
import { useTableKeyboardShortcuts } from '../hooks/useTableKeyboardShortcuts';
import { useScreenReaderAnnouncements } from './ScreenReaderAnnouncements';
import SizeFilterControls from './SizeFilterControls';
import EnhancedSelectionToolbar from './EnhancedSelectionToolbar';
import TableControls from './TableControls';
import ExpandableRow from './ExpandableRow';
import KeyboardShortcutsHelp from './KeyboardShortcutsHelp';
import ScreenReaderAnnouncements from './ScreenReaderAnnouncements';

interface EnhancedResultsTableProps {
  entries: NodeModulesEntry[];
  selectedPaths: Set<string>;
  onToggleSelection: (path: string) => void;
  onRevealInFinder: (path: string) => void;
  onDelete: () => void;
  onExport?: () => void;
  onIgnore?: () => void;
  floatingToolbar?: boolean;
}

const EnhancedResultsTable: React.FC<EnhancedResultsTableProps> = ({
  entries,
  selectedPaths,
  onToggleSelection,
  onRevealInFinder,
  onDelete,
  onExport,
  onIgnore,
  floatingToolbar = false,
}) => {
  // State management
  const {
    preferences,
    processedEntries,
    updateSort,
    updateSizeFilter,
    updateDensity,
    updateColumns,
    toggleColumnVisibility,
    toggleRowExpansion,
    expandAll,
    collapseAll,
    resetPreferences,
  } = useTableState(entries);

  // Local state
  const [searchTerm, setSearchTerm] = useState('');
  const [expandedData, setExpandedData] = useState<Record<string, ExpandedRowData>>({});
  const [showKeyboardHelp, setShowKeyboardHelp] = useState(false);
  
  // Refs
  const searchInputRef = useRef<HTMLInputElement>(null);
  const tableRef = useRef<HTMLTableElement>(null);
  
  // Screen reader announcements
  const {
    announceSelection,
    announceSorting,
    announceFiltering,
    announceExpansion,
    announceDensityChange,
  } = useScreenReaderAnnouncements();

  // Filter by search term
  const filteredEntries = useMemo(() => {
    if (!searchTerm.trim()) return processedEntries;
    
    const term = searchTerm.toLowerCase();
    return processedEntries.filter(entry =>
      entry.projectPath.toLowerCase().includes(term) ||
      entry.path.toLowerCase().includes(term)
    );
  }, [processedEntries, searchTerm]);

  // Selection helpers
  const selectedSize = useMemo(() => {
    return entries
      .filter(entry => selectedPaths.has(entry.path))
      .reduce((sum, entry) => sum + entry.sizeBytes, 0);
  }, [entries, selectedPaths]);

  // Handle selection actions with accessibility announcements
  const handleSelectAll = useCallback(() => {
    const newSelectionCount = selectedPaths.size + filteredEntries.filter(entry => !selectedPaths.has(entry.path)).length;
    filteredEntries.forEach(entry => {
      if (!selectedPaths.has(entry.path)) {
        onToggleSelection(entry.path);
      }
    });
    
    setTimeout(() => {
      const totalSize = formatBytes(selectedSize + filteredEntries
        .filter(entry => !selectedPaths.has(entry.path))
        .reduce((sum, entry) => sum + entry.sizeBytes, 0));
      announceSelection(newSelectionCount, filteredEntries.length, totalSize);
    }, 100);
  }, [filteredEntries, selectedPaths, onToggleSelection, selectedSize, announceSelection]);

  const handleClearSelection = useCallback(() => {
    Array.from(selectedPaths).forEach(path => {
      onToggleSelection(path);
    });
    
    setTimeout(() => {
      announceSelection(0, filteredEntries.length, '0 B');
    }, 100);
  }, [selectedPaths, onToggleSelection, filteredEntries.length, announceSelection]);

  const handleInvertSelection = useCallback(() => {
    filteredEntries.forEach(entry => {
      onToggleSelection(entry.path);
    });
  }, [filteredEntries, onToggleSelection]);

  const handleSelectByThreshold = useCallback((threshold: number) => {
    filteredEntries
      .filter(entry => entry.sizeBytes >= threshold && !selectedPaths.has(entry.path))
      .forEach(entry => onToggleSelection(entry.path));
  }, [filteredEntries, selectedPaths, onToggleSelection]);

  const handleSelectSimilar = useCallback((type: 'project' | 'size') => {
    if (selectedPaths.size === 0) return;

    const selectedEntries = entries.filter(entry => selectedPaths.has(entry.path));
    
    if (type === 'project') {
      // Select all from same projects
      const projects = new Set(selectedEntries.map(e => e.projectPath));
      filteredEntries
        .filter(entry => projects.has(entry.projectPath) && !selectedPaths.has(entry.path))
        .forEach(entry => onToggleSelection(entry.path));
    } else if (type === 'size') {
      // Select similar sized items (within 20% range)
      const avgSize = selectedEntries.reduce((sum, e) => sum + e.sizeBytes, 0) / selectedEntries.length;
      const minSize = avgSize * 0.8;
      const maxSize = avgSize * 1.2;
      
      filteredEntries
        .filter(entry => 
          entry.sizeBytes >= minSize && 
          entry.sizeBytes <= maxSize && 
          !selectedPaths.has(entry.path)
        )
        .forEach(entry => onToggleSelection(entry.path));
    }
  }, [selectedPaths, entries, filteredEntries, onToggleSelection]);

  // Handle multi-column sorting with accessibility announcements
  const handleSort = useCallback((column: SortColumn, shiftKey = false) => {
    const currentConfig = preferences.sortConfigs.find(config => config.column === column);
    const direction = currentConfig?.direction === 'desc' ? 'asc' : 'desc';
    
    updateSort(column, shiftKey);
    
    setTimeout(() => {
      announceSorting(column, direction, shiftKey);
    }, 100);
  }, [updateSort, preferences.sortConfigs, announceSorting]);

  // Handle density toggle with accessibility announcements
  const handleToggleDensity = useCallback(() => {
    const newDensity = preferences.density === 'comfortable' ? 'compact' : 'comfortable';
    updateDensity(newDensity);
    
    setTimeout(() => {
      announceDensityChange(newDensity);
    }, 100);
  }, [preferences.density, updateDensity, announceDensityChange]);

  // Handle search focus
  const handleFocusSearch = useCallback(() => {
    searchInputRef.current?.focus();
  }, []);

  // Handle show help
  const handleShowHelp = useCallback(() => {
    setShowKeyboardHelp(true);
  }, []);

  // Load expanded data (mock implementation)
  const handleLoadExpandedData = useCallback(async (path: string): Promise<ExpandedRowData> => {
    // Mock loading delay
    await new Promise(resolve => setTimeout(resolve, 500));
    
    // Mock expanded data
    const mockData: ExpandedRowData = {
      dependencies: [
        { name: '@types/node', version: '18.15.0', size: 2.5 * 1024 * 1024, type: 'devDependency' },
        { name: 'typescript', version: '5.0.0', size: 45 * 1024 * 1024, type: 'devDependency' },
        { name: 'react', version: '18.2.0', size: 15 * 1024 * 1024, type: 'dependency' },
        { name: 'lodash', version: '4.17.21', size: 8 * 1024 * 1024, type: 'dependency' },
      ],
      fileTypes: [
        { extension: '.js', count: 1250, size: 45 * 1024 * 1024 },
        { extension: '.d.ts', count: 850, size: 12 * 1024 * 1024 },
        { extension: '.json', count: 45, size: 2.5 * 1024 * 1024 },
        { extension: '.md', count: 25, size: 0.8 * 1024 * 1024 },
      ],
      relatedFiles: [
        `${path}/package.json`,
        `${path}/README.md`,
        `${path}/tsconfig.json`,
        `${path}/webpack.config.js`,
      ],
      modificationHistory: [
        { timestamp: Date.now() - 86400000, action: 'Package installed', details: 'npm install' },
        { timestamp: Date.now() - 172800000, action: 'Dependencies updated', details: 'npm update' },
      ],
    };

    setExpandedData(prev => ({ ...prev, [path]: mockData }));
    return mockData;
  }, []);

  // Keyboard shortcuts
  const { shortcuts } = useTableKeyboardShortcuts({
    onSort: handleSort,
    onToggleDensity: handleToggleDensity,
    onSelectAll: handleSelectAll,
    onClearSelection: handleClearSelection,
    onInvertSelection: handleInvertSelection,
    onExpandAll: expandAll,
    onCollapseAll: collapseAll,
    onFocusSearch: handleFocusSearch,
    onShowHelp: handleShowHelp,
    selectedCount: selectedPaths.size,
    totalCount: entries.length,
  });

  // Sort icon component
  const SortIcon: React.FC<{ column: SortColumn }> = ({ column }) => {
    const sortConfig = preferences.sortConfigs.find(config => config.column === column);
    
    if (!sortConfig) {
      return (
        <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} 
            d="M7 16V4m0 0L3 8m4-4l4 4m6 0v12m0 0l4-4m-4 4l-4-4" 
          />
        </svg>
      );
    }

    return (
      <div className="flex items-center">
        {sortConfig.direction === 'asc' ? (
          <svg className="w-4 h-4 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 15l7-7 7 7" />
          </svg>
        ) : (
          <svg className="w-4 h-4 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
        )}
        {preferences.sortConfigs.length > 1 && (
          <span className="ml-1 text-xs text-blue-600 font-medium">
            {sortConfig.priority + 1}
          </span>
        )}
      </div>
    );
  };

  // Get visible columns in order
  const visibleColumns = preferences.columns
    .filter(col => col.visible)
    .sort((a, b) => a.order - b.order);

  return (
    <div className="w-full">
      {/* Search and Filters */}
      <div className="mb-4 flex flex-wrap items-center gap-4 justify-between">
        <div className="flex items-center gap-4">
          {/* Search */}
          <div className="relative">
            <input
              ref={searchInputRef}
              type="text"
              placeholder="Search projects..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <svg 
              className="absolute left-3 top-2.5 w-5 h-5 text-gray-400" 
              fill="none" 
              stroke="currentColor" 
              viewBox="0 0 24 24"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} 
                d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" 
              />
            </svg>
          </div>

          {/* Size Filter */}
          <SizeFilterControls
            filter={preferences.sizeFilter}
            onFilterChange={updateSizeFilter}
            totalCount={entries.length}
            filteredCount={processedEntries.length}
          />
        </div>

        {/* Selection Info (when not using floating toolbar) */}
        {!floatingToolbar && selectedPaths.size > 0 && (
          <div className="text-sm text-gray-600">
            {selectedPaths.size} selected • {formatBytes(selectedSize)}
          </div>
        )}
      </div>

      {/* Table Controls */}
      <TableControls
        density={preferences.density}
        onDensityChange={updateDensity}
        columns={preferences.columns}
        onColumnsChange={updateColumns}
        onExpandAll={expandAll}
        onCollapseAll={collapseAll}
        expandedCount={preferences.expandedRows.size}
        totalCount={filteredEntries.length}
      />

      {/* Selection Toolbar */}
      <EnhancedSelectionToolbar
        entries={filteredEntries}
        selectedPaths={selectedPaths}
        sizeFilter={preferences.sizeFilter}
        isFloating={floatingToolbar}
        onSelectAll={handleSelectAll}
        onClearSelection={handleClearSelection}
        onInvertSelection={handleInvertSelection}
        onSelectByThreshold={handleSelectByThreshold}
        onSelectSimilar={handleSelectSimilar}
        onDelete={onDelete}
        onExport={onExport}
        onIgnore={onIgnore}
      />

      {/* Table */}
      <div className="overflow-x-auto bg-white rounded-lg border border-gray-200">
        <table 
          ref={tableRef}
          className="min-w-full divide-y divide-gray-200"
          role="table"
          aria-label="Node modules entries"
        >
          <thead className="bg-gray-50 sticky top-0 z-10">
            <tr>
              {visibleColumns.map((column) => {
                if (column.key === 'select') {
                  return (
                    <th key={column.key} className="px-6 py-3 text-left" style={{ width: column.width }}>
                      <input
                        type="checkbox"
                        checked={filteredEntries.length > 0 && selectedPaths.size === filteredEntries.length}
                        indeterminate={selectedPaths.size > 0 && selectedPaths.size < filteredEntries.length}
                        onChange={selectedPaths.size === filteredEntries.length ? handleClearSelection : handleSelectAll}
                        className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                        aria-label="Select all visible items"
                      />
                    </th>
                  );
                }

                if (column.key === 'actions') {
                  return (
                    <th key={column.key} className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Actions
                    </th>
                  );
                }

                const sortableColumns: SortColumn[] = ['project', 'path', 'size', 'lastModified'];
                const isSortable = sortableColumns.includes(column.key as SortColumn);

                return (
                  <th 
                    key={column.key}
                    className={`px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider ${
                      isSortable ? 'cursor-pointer hover:bg-gray-100 select-none' : ''
                    }`}
                    style={{ width: column.width }}
                    onClick={isSortable ? (e) => handleSort(column.key as SortColumn, e.shiftKey) : undefined}
                    onKeyDown={isSortable ? (e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        handleSort(column.key as SortColumn, e.shiftKey);
                      }
                    } : undefined}
                    tabIndex={isSortable ? 0 : undefined}
                    role={isSortable ? 'button' : undefined}
                    aria-label={isSortable ? `Sort by ${column.label}` : undefined}
                  >
                    <div className="flex items-center gap-1">
                      {column.label}
                      {isSortable && <SortIcon column={column.key as SortColumn} />}
                    </div>
                  </th>
                );
              })}
            </tr>
          </thead>
          
          <tbody className="bg-white divide-y divide-gray-200">
            {filteredEntries.map((entry) => (
              <ExpandableRow
                key={entry.path}
                entry={entry}
                isSelected={selectedPaths.has(entry.path)}
                isExpanded={preferences.expandedRows.has(entry.path)}
                onToggleSelection={onToggleSelection}
                onToggleExpansion={toggleRowExpansion}
                onRevealInFinder={onRevealInFinder}
                density={preferences.density}
                expandedData={expandedData[entry.path]}
                onLoadExpandedData={handleLoadExpandedData}
              />
            ))}
          </tbody>
        </table>
        
        {/* Empty State */}
        {filteredEntries.length === 0 && (
          <div className="text-center py-12 text-gray-500">
            {searchTerm ? (
              <div>
                <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
                <h3 className="mt-2 text-sm font-medium text-gray-900">No projects match your search</h3>
                <p className="mt-1 text-sm text-gray-500">Try adjusting your search terms or filters</p>
              </div>
            ) : processedEntries.length < entries.length ? (
              <div>
                <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.707A1 1 0 013 7V4z" />
                </svg>
                <h3 className="mt-2 text-sm font-medium text-gray-900">No items match your filter</h3>
                <p className="mt-1 text-sm text-gray-500">Try adjusting your size filter</p>
              </div>
            ) : (
              <div>
                <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z" />
                </svg>
                <h3 className="mt-2 text-sm font-medium text-gray-900">No node_modules folders found</h3>
                <p className="mt-1 text-sm text-gray-500">Run a scan to find node_modules directories</p>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Accessibility Components */}
      <ScreenReaderAnnouncements />
      
      <KeyboardShortcutsHelp
        isOpen={showKeyboardHelp}
        onClose={() => setShowKeyboardHelp(false)}
        shortcuts={shortcuts}
      />
    </div>
  );
};

export default EnhancedResultsTable;