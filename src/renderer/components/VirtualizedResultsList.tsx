import React, { useCallback, useRef, useEffect, useState, useMemo } from 'react';
import { FixedSizeList as List, ListChildComponentProps } from 'react-window';
import InfiniteLoader from 'react-window-infinite-loader';
import AutoSizer from 'react-virtualized-auto-sizer';
import { useCompactMode } from '../contexts/CompactModeContext';
import {
  FolderIcon,
  ChevronRightIcon,
  ChevronDownIcon,
  CheckIcon,
  DocumentTextIcon,
  TrashIcon,
  ArchiveBoxIcon
} from '@heroicons/react/24/outline';

export interface ResultItem {
  id: string;
  path: string;
  name: string;
  size: number;
  sizeFormatted: string;
  lastModified: Date;
  projectType?: 'npm' | 'yarn' | 'pnpm' | 'unknown';
  packageCount?: number;
  depth?: number;
  isExpanded?: boolean;
  isSelected?: boolean;
  hasChildren?: boolean;
  children?: ResultItem[];
  parentId?: string;
}

interface VirtualizedResultsListProps {
  items: ResultItem[];
  selectedItems: Set<string>;
  expandedItems: Set<string>;
  onItemSelect: (id: string, isMultiple?: boolean) => void;
  onItemToggle: (id: string) => void;
  onItemsDelete?: (ids: string[]) => void;
  onItemsArchive?: (ids: string[]) => void;
  isLoading?: boolean;
  hasMore?: boolean;
  loadMore?: () => Promise<void>;
  searchQuery?: string;
  sortBy?: 'name' | 'size' | 'date' | 'type';
  sortOrder?: 'asc' | 'desc';
  showCheckboxes?: boolean;
  showActions?: boolean;
  emptyMessage?: string;
  className?: string;
}

const VirtualizedResultsList: React.FC<VirtualizedResultsListProps> = ({
  items,
  selectedItems,
  expandedItems,
  onItemSelect,
  onItemToggle,
  onItemsDelete,
  onItemsArchive,
  isLoading = false,
  hasMore = false,
  loadMore,
  searchQuery = '',
  sortBy = 'name',
  sortOrder = 'asc',
  showCheckboxes = true,
  showActions = true,
  emptyMessage = 'No results found',
  className = ''
}) => {
  const { density } = useCompactMode();
  const listRef = useRef<List>(null);
  const [focusedIndex, setFocusedIndex] = useState<number>(-1);
  
  // Calculate row height based on density
  const rowHeight = useMemo(() => {
    switch (density) {
      case 'compact':
        return 48;
      case 'spacious':
        return 72;
      default:
        return 60;
    }
  }, [density]);

  // Flatten items for virtualization including expanded children
  const flattenedItems = useMemo(() => {
    const flattened: (ResultItem & { level: number })[] = [];
    
    const addItems = (items: ResultItem[], level: number = 0) => {
      items.forEach(item => {
        flattened.push({ ...item, level });
        if (item.hasChildren && expandedItems.has(item.id) && item.children) {
          addItems(item.children, level + 1);
        }
      });
    };
    
    addItems(items);
    return flattened;
  }, [items, expandedItems]);

  // Filter and sort items
  const processedItems = useMemo(() => {
    let processed = [...flattenedItems];
    
    // Apply search filter
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      processed = processed.filter(item => 
        item.name.toLowerCase().includes(query) ||
        item.path.toLowerCase().includes(query)
      );
    }
    
    // Apply sorting
    processed.sort((a, b) => {
      let comparison = 0;
      
      switch (sortBy) {
        case 'name':
          comparison = a.name.localeCompare(b.name);
          break;
        case 'size':
          comparison = a.size - b.size;
          break;
        case 'date':
          comparison = a.lastModified.getTime() - b.lastModified.getTime();
          break;
        case 'type':
          comparison = (a.projectType || '').localeCompare(b.projectType || '');
          break;
      }
      
      return sortOrder === 'asc' ? comparison : -comparison;
    });
    
    return processed;
  }, [flattenedItems, searchQuery, sortBy, sortOrder]);

  // Infinite loading
  const isItemLoaded = useCallback((index: number) => {
    return !hasMore || index < processedItems.length;
  }, [hasMore, processedItems.length]);

  const loadMoreItems = useCallback(async () => {
    if (loadMore && !isLoading) {
      await loadMore();
    }
  }, [loadMore, isLoading]);

  // Keyboard navigation
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (!listRef.current) return;
      
      const itemCount = processedItems.length;
      if (itemCount === 0) return;
      
      let newIndex = focusedIndex;
      
      switch (event.key) {
        case 'ArrowDown':
          event.preventDefault();
          newIndex = Math.min(focusedIndex + 1, itemCount - 1);
          break;
        case 'ArrowUp':
          event.preventDefault();
          newIndex = Math.max(focusedIndex - 1, 0);
          break;
        case 'Home':
          event.preventDefault();
          newIndex = 0;
          break;
        case 'End':
          event.preventDefault();
          newIndex = itemCount - 1;
          break;
        case ' ':
        case 'Enter':
          event.preventDefault();
          if (focusedIndex >= 0 && focusedIndex < itemCount) {
            const item = processedItems[focusedIndex];
            if (event.key === ' ') {
              onItemSelect(item.id, event.shiftKey);
            } else if (item.hasChildren) {
              onItemToggle(item.id);
            }
          }
          break;
        case 'ArrowRight':
          if (focusedIndex >= 0 && focusedIndex < itemCount) {
            const item = processedItems[focusedIndex];
            if (item.hasChildren && !expandedItems.has(item.id)) {
              event.preventDefault();
              onItemToggle(item.id);
            }
          }
          break;
        case 'ArrowLeft':
          if (focusedIndex >= 0 && focusedIndex < itemCount) {
            const item = processedItems[focusedIndex];
            if (item.hasChildren && expandedItems.has(item.id)) {
              event.preventDefault();
              onItemToggle(item.id);
            }
          }
          break;
      }
      
      if (newIndex !== focusedIndex) {
        setFocusedIndex(newIndex);
        listRef.current.scrollToItem(newIndex, 'smart');
      }
    };
    
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [focusedIndex, processedItems, expandedItems, onItemSelect, onItemToggle]);

  // Row renderer
  const Row = ({ index, style }: ListChildComponentProps) => {
    const item = processedItems[index];
    if (!item) return null;
    
    const isSelected = selectedItems.has(item.id);
    const isExpanded = expandedItems.has(item.id);
    const isFocused = index === focusedIndex;
    const indent = (item.level || 0) * 24;
    
    const handleClick = (event: React.MouseEvent) => {
      event.stopPropagation();
      onItemSelect(item.id, event.shiftKey || event.metaKey || event.ctrlKey);
      setFocusedIndex(index);
    };
    
    const handleToggle = (event: React.MouseEvent) => {
      event.stopPropagation();
      onItemToggle(item.id);
    };
    
    const handleDelete = (event: React.MouseEvent) => {
      event.stopPropagation();
      if (onItemsDelete) {
        onItemsDelete([item.id]);
      }
    };
    
    const handleArchive = (event: React.MouseEvent) => {
      event.stopPropagation();
      if (onItemsArchive) {
        onItemsArchive([item.id]);
      }
    };
    
    const getProjectIcon = () => {
      switch (item.projectType) {
        case 'npm':
          return <div className="w-4 h-4 bg-red-500 rounded-sm" title="npm" />;
        case 'yarn':
          return <div className="w-4 h-4 bg-blue-500 rounded-sm" title="yarn" />;
        case 'pnpm':
          return <div className="w-4 h-4 bg-orange-500 rounded-sm" title="pnpm" />;
        default:
          return <FolderIcon className="w-4 h-4 text-gray-400" />;
      }
    };
    
    return (
      <div
        style={{
          ...style,
          paddingLeft: `${indent + 12}px`
        }}
        className={`
          flex items-center px-3 border-b border-gray-100 dark:border-gray-800
          hover:bg-gray-50 dark:hover:bg-gray-800 cursor-pointer
          ${isSelected ? 'bg-blue-50 dark:bg-blue-900/20' : ''}
          ${isFocused ? 'ring-2 ring-blue-500 ring-inset' : ''}
        `}
        onClick={handleClick}
        role="row"
        aria-selected={isSelected}
        tabIndex={isFocused ? 0 : -1}
      >
        {/* Expand/Collapse */}
        {item.hasChildren && (
          <button
            onClick={handleToggle}
            className="p-1 mr-1 hover:bg-gray-200 dark:hover:bg-gray-700 rounded"
            aria-label={isExpanded ? 'Collapse' : 'Expand'}
          >
            {isExpanded ? (
              <ChevronDownIcon className="w-4 h-4" />
            ) : (
              <ChevronRightIcon className="w-4 h-4" />
            )}
          </button>
        )}
        {!item.hasChildren && <div className="w-6 mr-1" />}
        
        {/* Checkbox */}
        {showCheckboxes && (
          <div className="mr-3">
            <input
              type="checkbox"
              checked={isSelected}
              onChange={() => {}}
              className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
              aria-label={`Select ${item.name}`}
            />
          </div>
        )}
        
        {/* Icon */}
        <div className="mr-3 flex-shrink-0">
          {getProjectIcon()}
        </div>
        
        {/* Name */}
        <div className="flex-1 min-w-0">
          <div className="truncate font-medium text-gray-900 dark:text-white">
            {item.name}
          </div>
          <div className="truncate text-xs text-gray-500 dark:text-gray-400">
            {item.path}
          </div>
        </div>
        
        {/* Size */}
        <div className="mx-4 text-sm text-gray-600 dark:text-gray-400 flex-shrink-0">
          {item.sizeFormatted}
        </div>
        
        {/* Package Count */}
        {item.packageCount !== undefined && (
          <div className="mx-2 text-xs text-gray-500 dark:text-gray-500 flex-shrink-0">
            {item.packageCount} pkgs
          </div>
        )}
        
        {/* Last Modified */}
        <div className="mx-4 text-sm text-gray-500 dark:text-gray-500 flex-shrink-0">
          {new Date(item.lastModified).toLocaleDateString()}
        </div>
        
        {/* Actions */}
        {showActions && (
          <div className="flex items-center space-x-1 ml-4">
            <button
              onClick={handleArchive}
              className="p-1 hover:bg-gray-200 dark:hover:bg-gray-700 rounded"
              aria-label="Archive"
              title="Archive"
            >
              <ArchiveBoxIcon className="w-4 h-4 text-gray-400" />
            </button>
            <button
              onClick={handleDelete}
              className="p-1 hover:bg-red-100 dark:hover:bg-red-900/30 rounded"
              aria-label="Delete"
              title="Delete"
            >
              <TrashIcon className="w-4 h-4 text-gray-400 hover:text-red-600" />
            </button>
          </div>
        )}
      </div>
    );
  };

  // Empty state
  if (processedItems.length === 0 && !isLoading) {
    return (
      <div className="flex flex-col items-center justify-center h-64 text-gray-500 dark:text-gray-400">
        <FolderIcon className="w-12 h-12 mb-3 text-gray-300 dark:text-gray-600" />
        <p className="text-lg font-medium">{emptyMessage}</p>
        {searchQuery && (
          <p className="text-sm mt-2">
            No results found for "{searchQuery}"
          </p>
        )}
      </div>
    );
  }

  return (
    <div className={`w-full h-full ${className}`}>
      <AutoSizer>
        {({ height, width }) => (
          <InfiniteLoader
            isItemLoaded={isItemLoaded}
            itemCount={hasMore ? processedItems.length + 1 : processedItems.length}
            loadMoreItems={loadMoreItems}
          >
            {({ onItemsRendered, ref }) => (
              <List
                ref={(list) => {
                  ref(list);
                  // @ts-ignore
                  listRef.current = list;
                }}
                height={height}
                width={width}
                itemCount={processedItems.length}
                itemSize={rowHeight}
                onItemsRendered={onItemsRendered}
                className="virtualized-list"
              >
                {Row}
              </List>
            )}
          </InfiniteLoader>
        )}
      </AutoSizer>
      
      {/* Loading indicator */}
      {isLoading && (
        <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg px-4 py-2 flex items-center">
            <svg className="animate-spin h-4 w-4 mr-2 text-blue-600" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
            </svg>
            Loading more results...
          </div>
        </div>
      )}
    </div>
  );
};

export default VirtualizedResultsList;