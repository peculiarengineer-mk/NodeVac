import { useState, useCallback, useMemo, useRef, useEffect } from 'react';
import { ResultItem } from '../components/VirtualizedResultsList';

interface UseVirtualizedListOptions {
  initialItems?: ResultItem[];
  pageSize?: number;
  enableInfiniteScroll?: boolean;
  enableSearch?: boolean;
  enableSort?: boolean;
  enableSelection?: boolean;
  enableExpansion?: boolean;
}

interface UseVirtualizedListReturn {
  // Data
  items: ResultItem[];
  displayedItems: ResultItem[];
  selectedItems: Set<string>;
  expandedItems: Set<string>;
  
  // State
  isLoading: boolean;
  hasMore: boolean;
  searchQuery: string;
  sortBy: 'name' | 'size' | 'date' | 'type';
  sortOrder: 'asc' | 'desc';
  currentPage: number;
  totalPages: number;
  totalItems: number;
  
  // Actions
  setItems: (items: ResultItem[]) => void;
  addItems: (items: ResultItem[]) => void;
  removeItems: (ids: string[]) => void;
  updateItem: (id: string, updates: Partial<ResultItem>) => void;
  
  // Selection
  selectItem: (id: string, isMultiple?: boolean) => void;
  selectAll: () => void;
  deselectAll: () => void;
  toggleSelection: (id: string) => void;
  selectRange: (fromId: string, toId: string) => void;
  
  // Expansion
  toggleExpansion: (id: string) => void;
  expandAll: () => void;
  collapseAll: () => void;
  
  // Search & Sort
  setSearchQuery: (query: string) => void;
  setSortBy: (field: 'name' | 'size' | 'date' | 'type') => void;
  setSortOrder: (order: 'asc' | 'desc') => void;
  toggleSort: (field: 'name' | 'size' | 'date' | 'type') => void;
  
  // Infinite Scroll
  loadMore: () => Promise<void>;
  reset: () => void;
  
  // Utilities
  getSelectedItems: () => ResultItem[];
  getItemById: (id: string) => ResultItem | undefined;
  getItemIndex: (id: string) => number;
}

export const useVirtualizedList = (
  options: UseVirtualizedListOptions = {}
): UseVirtualizedListReturn => {
  const {
    initialItems = [],
    pageSize = 50,
    enableInfiniteScroll = true,
    enableSearch = true,
    enableSort = true,
    enableSelection = true,
    enableExpansion = true
  } = options;

  // Core state
  const [items, setItemsState] = useState<ResultItem[]>(initialItems);
  const [selectedItems, setSelectedItems] = useState<Set<string>>(new Set());
  const [expandedItems, setExpandedItems] = useState<Set<string>>(new Set());
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'name' | 'size' | 'date' | 'type'>('name');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');
  
  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [isLoading, setIsLoading] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  
  // Refs
  const lastSelectedId = useRef<string | null>(null);
  const itemsMap = useRef<Map<string, ResultItem>>(new Map());

  // Update items map when items change
  useEffect(() => {
    itemsMap.current.clear();
    const buildMap = (items: ResultItem[]) => {
      items.forEach(item => {
        itemsMap.current.set(item.id, item);
        if (item.children) {
          buildMap(item.children);
        }
      });
    };
    buildMap(items);
  }, [items]);

  // Calculate displayed items based on search and sort
  const displayedItems = useMemo(() => {
    let result = [...items];
    
    // Apply search filter
    if (enableSearch && searchQuery) {
      const query = searchQuery.toLowerCase();
      const filterItems = (items: ResultItem[]): ResultItem[] => {
        return items.filter(item => {
          const matchesSearch = 
            item.name.toLowerCase().includes(query) ||
            item.path.toLowerCase().includes(query);
          
          if (matchesSearch) return true;
          
          // Check if any children match
          if (item.children) {
            const filteredChildren = filterItems(item.children);
            if (filteredChildren.length > 0) {
              item.children = filteredChildren;
              return true;
            }
          }
          
          return false;
        });
      };
      result = filterItems(result);
    }
    
    // Apply sorting
    if (enableSort) {
      const sortItems = (items: ResultItem[]): ResultItem[] => {
        const sorted = [...items].sort((a, b) => {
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
        
        // Recursively sort children
        return sorted.map(item => ({
          ...item,
          children: item.children ? sortItems(item.children) : undefined
        }));
      };
      result = sortItems(result);
    }
    
    return result;
  }, [items, searchQuery, sortBy, sortOrder, enableSearch, enableSort]);

  // Calculate pagination
  const totalItems = displayedItems.length;
  const totalPages = Math.ceil(totalItems / pageSize);

  // Actions
  const setItems = useCallback((newItems: ResultItem[]) => {
    setItemsState(newItems);
    setCurrentPage(1);
    setHasMore(true);
  }, []);

  const addItems = useCallback((newItems: ResultItem[]) => {
    setItemsState(prev => [...prev, ...newItems]);
  }, []);

  const removeItems = useCallback((ids: string[]) => {
    const idsSet = new Set(ids);
    
    const removeFromList = (items: ResultItem[]): ResultItem[] => {
      return items.filter(item => {
        if (idsSet.has(item.id)) {
          return false;
        }
        if (item.children) {
          item.children = removeFromList(item.children);
        }
        return true;
      });
    };
    
    setItemsState(prev => removeFromList(prev));
    setSelectedItems(prev => {
      const newSet = new Set(prev);
      ids.forEach(id => newSet.delete(id));
      return newSet;
    });
  }, []);

  const updateItem = useCallback((id: string, updates: Partial<ResultItem>) => {
    const updateInList = (items: ResultItem[]): ResultItem[] => {
      return items.map(item => {
        if (item.id === id) {
          return { ...item, ...updates };
        }
        if (item.children) {
          return { ...item, children: updateInList(item.children) };
        }
        return item;
      });
    };
    
    setItemsState(prev => updateInList(prev));
  }, []);

  // Selection actions
  const selectItem = useCallback((id: string, isMultiple = false) => {
    if (!enableSelection) return;
    
    setSelectedItems(prev => {
      const newSet = new Set(prev);
      
      if (isMultiple) {
        if (newSet.has(id)) {
          newSet.delete(id);
        } else {
          newSet.add(id);
        }
      } else {
        newSet.clear();
        newSet.add(id);
      }
      
      lastSelectedId.current = id;
      return newSet;
    });
  }, [enableSelection]);

  const selectAll = useCallback(() => {
    if (!enableSelection) return;
    
    const allIds = new Set<string>();
    const collectIds = (items: ResultItem[]) => {
      items.forEach(item => {
        allIds.add(item.id);
        if (item.children) {
          collectIds(item.children);
        }
      });
    };
    collectIds(displayedItems);
    
    setSelectedItems(allIds);
  }, [enableSelection, displayedItems]);

  const deselectAll = useCallback(() => {
    setSelectedItems(new Set());
    lastSelectedId.current = null;
  }, []);

  const toggleSelection = useCallback((id: string) => {
    selectItem(id, true);
  }, [selectItem]);

  const selectRange = useCallback((fromId: string, toId: string) => {
    if (!enableSelection) return;
    
    const flatItems: string[] = [];
    const flatten = (items: ResultItem[]) => {
      items.forEach(item => {
        flatItems.push(item.id);
        if (item.children && expandedItems.has(item.id)) {
          flatten(item.children);
        }
      });
    };
    flatten(displayedItems);
    
    const fromIndex = flatItems.indexOf(fromId);
    const toIndex = flatItems.indexOf(toId);
    
    if (fromIndex !== -1 && toIndex !== -1) {
      const start = Math.min(fromIndex, toIndex);
      const end = Math.max(fromIndex, toIndex);
      const rangeIds = flatItems.slice(start, end + 1);
      
      setSelectedItems(prev => {
        const newSet = new Set(prev);
        rangeIds.forEach(id => newSet.add(id));
        return newSet;
      });
    }
  }, [enableSelection, displayedItems, expandedItems]);

  // Expansion actions
  const toggleExpansion = useCallback((id: string) => {
    if (!enableExpansion) return;
    
    setExpandedItems(prev => {
      const newSet = new Set(prev);
      if (newSet.has(id)) {
        newSet.delete(id);
      } else {
        newSet.add(id);
      }
      return newSet;
    });
  }, [enableExpansion]);

  const expandAll = useCallback(() => {
    if (!enableExpansion) return;
    
    const allIds = new Set<string>();
    const collectExpandable = (items: ResultItem[]) => {
      items.forEach(item => {
        if (item.hasChildren) {
          allIds.add(item.id);
        }
        if (item.children) {
          collectExpandable(item.children);
        }
      });
    };
    collectExpandable(items);
    
    setExpandedItems(allIds);
  }, [enableExpansion, items]);

  const collapseAll = useCallback(() => {
    setExpandedItems(new Set());
  }, []);

  // Sort actions
  const toggleSort = useCallback((field: 'name' | 'size' | 'date' | 'type') => {
    if (!enableSort) return;
    
    if (sortBy === field) {
      setSortOrder(prev => prev === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(field);
      setSortOrder('asc');
    }
  }, [enableSort, sortBy]);

  // Infinite scroll
  const loadMore = useCallback(async () => {
    if (!enableInfiniteScroll || !hasMore || isLoading) return;
    
    setIsLoading(true);
    
    // Simulate loading more items
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    // In a real implementation, this would fetch from an API
    const newItems: ResultItem[] = [];
    const startIndex = items.length;
    for (let i = 0; i < pageSize; i++) {
      newItems.push({
        id: `item-${startIndex + i}`,
        path: `/path/to/project-${startIndex + i}/node_modules`,
        name: `project-${startIndex + i}`,
        size: Math.floor(Math.random() * 500000000),
        sizeFormatted: `${Math.floor(Math.random() * 500)} MB`,
        lastModified: new Date(),
        projectType: ['npm', 'yarn', 'pnpm', 'unknown'][Math.floor(Math.random() * 4)] as any,
        packageCount: Math.floor(Math.random() * 1000)
      });
    }
    
    addItems(newItems);
    setCurrentPage(prev => prev + 1);
    
    // Check if there are more items
    if (newItems.length < pageSize) {
      setHasMore(false);
    }
    
    setIsLoading(false);
  }, [enableInfiniteScroll, hasMore, isLoading, items.length, pageSize, addItems]);

  // Reset
  const reset = useCallback(() => {
    setItemsState([]);
    setSelectedItems(new Set());
    setExpandedItems(new Set());
    setSearchQuery('');
    setSortBy('name');
    setSortOrder('asc');
    setCurrentPage(1);
    setHasMore(true);
    lastSelectedId.current = null;
  }, []);

  // Utilities
  const getSelectedItems = useCallback((): ResultItem[] => {
    return Array.from(selectedItems)
      .map(id => itemsMap.current.get(id))
      .filter(Boolean) as ResultItem[];
  }, [selectedItems]);

  const getItemById = useCallback((id: string): ResultItem | undefined => {
    return itemsMap.current.get(id);
  }, []);

  const getItemIndex = useCallback((id: string): number => {
    const flatItems: string[] = [];
    const flatten = (items: ResultItem[]) => {
      items.forEach(item => {
        flatItems.push(item.id);
        if (item.children && expandedItems.has(item.id)) {
          flatten(item.children);
        }
      });
    };
    flatten(displayedItems);
    
    return flatItems.indexOf(id);
  }, [displayedItems, expandedItems]);

  return {
    // Data
    items,
    displayedItems,
    selectedItems,
    expandedItems,
    
    // State
    isLoading,
    hasMore,
    searchQuery,
    sortBy,
    sortOrder,
    currentPage,
    totalPages,
    totalItems,
    
    // Actions
    setItems,
    addItems,
    removeItems,
    updateItem,
    
    // Selection
    selectItem,
    selectAll,
    deselectAll,
    toggleSelection,
    selectRange,
    
    // Expansion
    toggleExpansion,
    expandAll,
    collapseAll,
    
    // Search & Sort
    setSearchQuery,
    setSortBy,
    setSortOrder,
    toggleSort,
    
    // Infinite Scroll
    loadMore,
    reset,
    
    // Utilities
    getSelectedItems,
    getItemById,
    getItemIndex
  };
};