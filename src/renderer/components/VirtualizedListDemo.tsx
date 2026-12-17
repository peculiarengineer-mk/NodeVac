import React, { useEffect, useState } from 'react';
import VirtualizedResultsList, { ResultItem } from './VirtualizedResultsList';
import { useVirtualizedList } from '../hooks/useVirtualizedList';
import {
  MagnifyingGlassIcon,
  ArrowsUpDownIcon,
  TableCellsIcon,
  PlusIcon,
  TrashIcon,
  FolderOpenIcon,
  FolderIcon,
  ChartBarIcon
} from '@heroicons/react/24/outline';

// Generate mock data
const generateMockData = (count: number, startIndex: number = 0): ResultItem[] => {
  const items: ResultItem[] = [];
  const projectTypes: Array<'npm' | 'yarn' | 'pnpm' | 'unknown'> = ['npm', 'yarn', 'pnpm', 'unknown'];
  
  for (let i = 0; i < count; i++) {
    const hasChildren = Math.random() > 0.7;
    const item: ResultItem = {
      id: `item-${startIndex + i}`,
      path: `/Users/username/projects/project-${startIndex + i}/node_modules`,
      name: `project-${startIndex + i}`,
      size: Math.floor(Math.random() * 500000000) + 1000000,
      sizeFormatted: `${Math.floor(Math.random() * 500) + 1} MB`,
      lastModified: new Date(Date.now() - Math.floor(Math.random() * 30) * 24 * 60 * 60 * 1000),
      projectType: projectTypes[Math.floor(Math.random() * projectTypes.length)],
      packageCount: Math.floor(Math.random() * 1000) + 10,
      hasChildren,
      children: hasChildren ? generateMockData(Math.floor(Math.random() * 5) + 1, (startIndex + i) * 100) : undefined
    };
    items.push(item);
  }
  
  return items;
};

const VirtualizedListDemo: React.FC = () => {
  const [dataSize, setDataSize] = useState(1000);
  const [enableInfinite, setEnableInfinite] = useState(true);
  
  const {
    items,
    displayedItems,
    selectedItems,
    expandedItems,
    isLoading,
    hasMore,
    searchQuery,
    sortBy,
    sortOrder,
    totalItems,
    setItems,
    addItems,
    removeItems,
    selectItem,
    selectAll,
    deselectAll,
    toggleExpansion,
    expandAll,
    collapseAll,
    setSearchQuery,
    toggleSort,
    loadMore,
    reset,
    getSelectedItems
  } = useVirtualizedList({
    pageSize: 50,
    enableInfiniteScroll: enableInfinite
  });

  // Initialize with mock data
  useEffect(() => {
    const initialData = generateMockData(dataSize);
    setItems(initialData);
  }, [dataSize, setItems]);

  // Load more mock data for infinite scroll
  const handleLoadMore = async () => {
    if (!hasMore || isLoading) return;
    
    // Simulate API delay
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    const newItems = generateMockData(50, items.length);
    addItems(newItems);
    
    // Stop after 5000 items for demo
    if (items.length + newItems.length >= 5000) {
      // In real implementation, set hasMore based on API response
    }
  };

  const handleDeleteSelected = () => {
    const selected = getSelectedItems();
    if (selected.length > 0) {
      const ids = selected.map(item => item.id);
      removeItems(ids);
      deselectAll();
    }
  };

  const handleGenerateData = () => {
    const newData = generateMockData(dataSize);
    setItems(newData);
  };

  const stats = {
    total: totalItems,
    selected: selectedItems.size,
    expanded: expandedItems.size,
    loaded: items.length
  };

  return (
    <div className="p-6 max-w-full h-screen flex flex-col">
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg flex flex-col h-full">
        {/* Header */}
        <div className="p-6 border-b border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center">
              <div className="w-12 h-12 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-lg flex items-center justify-center mr-4">
                <TableCellsIcon className="w-6 h-6 text-white" />
              </div>
              <div>
                <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
                  Virtualized Results List Demo
                </h2>
                <p className="text-gray-600 dark:text-gray-400">
                  High-performance list rendering for large datasets
                </p>
              </div>
            </div>
          </div>

          {/* Controls */}
          <div className="flex flex-wrap gap-4">
            {/* Search */}
            <div className="flex-1 min-w-64">
              <div className="relative">
                <MagnifyingGlassIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search projects..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                />
              </div>
            </div>

            {/* Sort Controls */}
            <div className="flex items-center space-x-2">
              <button
                onClick={() => toggleSort('name')}
                className={`px-3 py-2 rounded-lg border ${
                  sortBy === 'name' 
                    ? 'bg-blue-50 dark:bg-blue-900/30 border-blue-500' 
                    : 'border-gray-300 dark:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-700'
                }`}
              >
                Name {sortBy === 'name' && (sortOrder === 'asc' ? '↑' : '↓')}
              </button>
              <button
                onClick={() => toggleSort('size')}
                className={`px-3 py-2 rounded-lg border ${
                  sortBy === 'size' 
                    ? 'bg-blue-50 dark:bg-blue-900/30 border-blue-500' 
                    : 'border-gray-300 dark:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-700'
                }`}
              >
                Size {sortBy === 'size' && (sortOrder === 'asc' ? '↑' : '↓')}
              </button>
              <button
                onClick={() => toggleSort('date')}
                className={`px-3 py-2 rounded-lg border ${
                  sortBy === 'date' 
                    ? 'bg-blue-50 dark:bg-blue-900/30 border-blue-500' 
                    : 'border-gray-300 dark:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-700'
                }`}
              >
                Date {sortBy === 'date' && (sortOrder === 'asc' ? '↑' : '↓')}
              </button>
            </div>

            {/* Actions */}
            <div className="flex items-center space-x-2">
              <button
                onClick={selectAll}
                className="px-3 py-2 text-sm bg-gray-100 dark:bg-gray-700 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-600"
              >
                Select All
              </button>
              <button
                onClick={deselectAll}
                className="px-3 py-2 text-sm bg-gray-100 dark:bg-gray-700 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-600"
                disabled={selectedItems.size === 0}
              >
                Clear
              </button>
              <button
                onClick={expandAll}
                className="px-3 py-2 text-sm bg-gray-100 dark:bg-gray-700 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-600"
                title="Expand All"
              >
                <FolderOpenIcon className="w-4 h-4" />
              </button>
              <button
                onClick={collapseAll}
                className="px-3 py-2 text-sm bg-gray-100 dark:bg-gray-700 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-600"
                title="Collapse All"
              >
                <FolderIcon className="w-4 h-4" />
              </button>
              <button
                onClick={handleDeleteSelected}
                className="px-3 py-2 text-sm bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300 rounded-lg hover:bg-red-200 dark:hover:bg-red-900/50"
                disabled={selectedItems.size === 0}
              >
                <TrashIcon className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Stats Bar */}
          <div className="flex items-center justify-between mt-4 p-3 bg-gray-50 dark:bg-gray-900/50 rounded-lg">
            <div className="flex items-center space-x-6 text-sm">
              <div className="flex items-center">
                <ChartBarIcon className="w-4 h-4 mr-1 text-gray-400" />
                <span className="text-gray-600 dark:text-gray-400">Total:</span>
                <span className="ml-1 font-medium text-gray-900 dark:text-white">{stats.total}</span>
              </div>
              <div className="flex items-center">
                <span className="text-gray-600 dark:text-gray-400">Selected:</span>
                <span className="ml-1 font-medium text-gray-900 dark:text-white">{stats.selected}</span>
              </div>
              <div className="flex items-center">
                <span className="text-gray-600 dark:text-gray-400">Expanded:</span>
                <span className="ml-1 font-medium text-gray-900 dark:text-white">{stats.expanded}</span>
              </div>
              <div className="flex items-center">
                <span className="text-gray-600 dark:text-gray-400">Loaded:</span>
                <span className="ml-1 font-medium text-gray-900 dark:text-white">{stats.loaded}</span>
              </div>
            </div>

            {/* Data Controls */}
            <div className="flex items-center space-x-3">
              <label className="flex items-center text-sm">
                <input
                  type="checkbox"
                  checked={enableInfinite}
                  onChange={(e) => setEnableInfinite(e.target.checked)}
                  className="mr-2 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                />
                <span className="text-gray-700 dark:text-gray-300">Infinite Scroll</span>
              </label>
              
              <div className="flex items-center space-x-2">
                <label className="text-sm text-gray-700 dark:text-gray-300">
                  Data Size:
                </label>
                <select
                  value={dataSize}
                  onChange={(e) => setDataSize(Number(e.target.value))}
                  className="px-2 py-1 text-sm border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-700"
                >
                  <option value={100}>100 items</option>
                  <option value={500}>500 items</option>
                  <option value={1000}>1,000 items</option>
                  <option value={5000}>5,000 items</option>
                  <option value={10000}>10,000 items</option>
                </select>
                <button
                  onClick={handleGenerateData}
                  className="px-3 py-1 text-sm bg-blue-600 text-white rounded hover:bg-blue-700"
                >
                  Generate
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Virtualized List */}
        <div className="flex-1 relative overflow-hidden">
          <VirtualizedResultsList
            items={displayedItems}
            selectedItems={selectedItems}
            expandedItems={expandedItems}
            onItemSelect={selectItem}
            onItemToggle={toggleExpansion}
            onItemsDelete={(ids) => {
              removeItems(ids);
            }}
            isLoading={isLoading}
            hasMore={enableInfinite ? hasMore : false}
            loadMore={enableInfinite ? handleLoadMore : undefined}
            searchQuery={searchQuery}
            sortBy={sortBy}
            sortOrder={sortOrder}
            showCheckboxes={true}
            showActions={true}
            emptyMessage="No projects found"
          />
        </div>

        {/* Performance Info */}
        <div className="p-4 border-t border-gray-200 dark:border-gray-700 bg-blue-50 dark:bg-blue-900/20">
          <div className="flex items-center justify-between">
            <div className="flex items-center">
              <div className="w-2 h-2 bg-green-500 rounded-full mr-2 animate-pulse" />
              <span className="text-sm text-gray-700 dark:text-gray-300">
                Virtualized rendering active - Only visible rows are rendered in the DOM
              </span>
            </div>
            <div className="text-xs text-gray-500 dark:text-gray-400">
              Performance optimized for 100,000+ items
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default VirtualizedListDemo;