import { useEffect, useMemo, useCallback, useRef } from 'react';
import { useKeyboardShortcuts, KeyboardShortcut } from '../contexts/KeyboardShortcutsContext';

interface TableShortcutsConfig {
  // Data management
  data?: any[];
  selectedItems?: any[];
  onSelectItem?: (item: any, index: number) => void;
  onSelectAll?: () => void;
  onSelectRange?: (startIndex: number, endIndex: number) => void;
  onDeselectAll?: () => void;
  onToggleSelection?: (item: any, index: number) => void;
  onInvertSelection?: () => void;

  // Navigation
  focusedIndex?: number;
  onFocusChange?: (index: number) => void;
  onExpandRow?: (item: any, index: number) => void;
  onCollapseRow?: (item: any, index: number) => void;
  onExpandAll?: () => void;
  onCollapseAll?: () => void;

  // Sorting
  onSort?: (column: string, direction?: 'asc' | 'desc', multiColumn?: boolean) => void;
  sortableColumns?: string[];
  
  // View controls
  onToggleDensity?: () => void;
  onToggleColumns?: () => void;
  onResetView?: () => void;

  // Actions
  onDelete?: (items: any[]) => void;
  onEdit?: (item: any, index: number) => void;
  onDuplicate?: (items: any[]) => void;
  onExport?: (items: any[]) => void;

  // Search and filter
  onFocusSearch?: () => void;
  onClearFilters?: () => void;

  // Configuration
  tableId?: string;
  isEnabled?: boolean;
  enableArrowNavigation?: boolean;
  enableSelection?: boolean;
  enableActions?: boolean;
  pageSize?: number;
  currentPage?: number;
  onPageChange?: (page: number) => void;
}

export const useEnhancedTableShortcuts = (config: TableShortcutsConfig) => {
  const { registerShortcut, unregisterShortcut } = useKeyboardShortcuts();
  const lastSelectedIndex = useRef<number>(-1);

  // Detect OS for keyboard shortcuts
  const isMac = navigator.platform.toUpperCase().indexOf('MAC') >= 0;
  const commandKey = isMac ? 'metaKey' : 'ctrlKey';

  const tableId = config.tableId || 'default-table';
  const isEnabled = config.isEnabled !== false;

  // Selection helpers
  const getSelectedIndices = useCallback(() => {
    if (!config.data || !config.selectedItems) return [];
    return config.selectedItems
      .map(item => config.data!.findIndex(d => d === item))
      .filter(index => index !== -1)
      .sort((a, b) => a - b);
  }, [config.data, config.selectedItems]);

  const selectRange = useCallback((startIndex: number, endIndex: number) => {
    if (!config.onSelectRange || !config.data) return;
    
    const start = Math.min(startIndex, endIndex);
    const end = Math.max(startIndex, endIndex);
    config.onSelectRange(start, end);
  }, [config.onSelectRange, config.data]);

  // Navigation helpers
  const navigateVertical = useCallback((direction: 'up' | 'down', extend = false) => {
    if (!config.data || !config.enableArrowNavigation) return;
    
    const currentIndex = config.focusedIndex ?? -1;
    const dataLength = config.data.length;
    
    let newIndex: number;
    if (direction === 'up') {
      newIndex = currentIndex <= 0 ? dataLength - 1 : currentIndex - 1;
    } else {
      newIndex = currentIndex >= dataLength - 1 ? 0 : currentIndex + 1;
    }

    config.onFocusChange?.(newIndex);

    // Handle selection extension
    if (extend && config.enableSelection && config.onSelectRange) {
      const startIndex = lastSelectedIndex.current !== -1 ? lastSelectedIndex.current : currentIndex;
      selectRange(startIndex, newIndex);
    } else if (config.enableSelection && config.onSelectItem && config.data[newIndex]) {
      lastSelectedIndex.current = newIndex;
      config.onSelectItem(config.data[newIndex], newIndex);
    }
  }, [config, selectRange]);

  const navigatePage = useCallback((direction: 'up' | 'down') => {
    if (!config.data || !config.enableArrowNavigation) return;
    
    const currentIndex = config.focusedIndex ?? 0;
    const pageSize = config.pageSize || 10;
    const dataLength = config.data.length;
    
    let newIndex: number;
    if (direction === 'up') {
      newIndex = Math.max(0, currentIndex - pageSize);
    } else {
      newIndex = Math.min(dataLength - 1, currentIndex + pageSize);
    }

    config.onFocusChange?.(newIndex);
  }, [config]);

  const navigateToEdge = useCallback((edge: 'home' | 'end') => {
    if (!config.data || !config.enableArrowNavigation) return;
    
    const newIndex = edge === 'home' ? 0 : config.data.length - 1;
    config.onFocusChange?.(newIndex);
  }, [config]);

  const shortcuts: KeyboardShortcut[] = useMemo(() => {
    if (!isEnabled) return [];

    return [
      // Navigation shortcuts
      {
        id: `table.${tableId}.arrow-up`,
        key: 'ArrowUp',
        action: () => navigateVertical('up'),
        description: 'Navigate up',
        category: 'Table',
        enabled: config.enableArrowNavigation && !!config.data?.length,
        priority: 70
      },
      {
        id: `table.${tableId}.arrow-down`,
        key: 'ArrowDown',
        action: () => navigateVertical('down'),
        description: 'Navigate down',
        category: 'Table',
        enabled: config.enableArrowNavigation && !!config.data?.length,
        priority: 70
      },
      {
        id: `table.${tableId}.shift-arrow-up`,
        key: 'ArrowUp',
        shiftKey: true,
        action: () => navigateVertical('up', true),
        description: 'Extend selection up',
        category: 'Table',
        enabled: config.enableArrowNavigation && config.enableSelection && !!config.data?.length,
        priority: 70
      },
      {
        id: `table.${tableId}.shift-arrow-down`,
        key: 'ArrowDown',
        shiftKey: true,
        action: () => navigateVertical('down', true),
        description: 'Extend selection down',
        category: 'Table',
        enabled: config.enableArrowNavigation && config.enableSelection && !!config.data?.length,
        priority: 70
      },
      {
        id: `table.${tableId}.page-up`,
        key: 'PageUp',
        action: () => navigatePage('up'),
        description: 'Page up',
        category: 'Table',
        enabled: config.enableArrowNavigation && !!config.data?.length,
        priority: 70
      },
      {
        id: `table.${tableId}.page-down`,
        key: 'PageDown',
        action: () => navigatePage('down'),
        description: 'Page down',
        category: 'Table',
        enabled: config.enableArrowNavigation && !!config.data?.length,
        priority: 70
      },
      {
        id: `table.${tableId}.home`,
        key: 'Home',
        action: () => navigateToEdge('home'),
        description: 'Go to first item',
        category: 'Table',
        enabled: config.enableArrowNavigation && !!config.data?.length,
        priority: 70
      },
      {
        id: `table.${tableId}.end`,
        key: 'End',
        action: () => navigateToEdge('end'),
        description: 'Go to last item',
        category: 'Table',
        enabled: config.enableArrowNavigation && !!config.data?.length,
        priority: 70
      },

      // Selection shortcuts
      {
        id: `table.${tableId}.select-all`,
        key: 'a',
        [commandKey]: true,
        action: () => config.onSelectAll?.(),
        description: 'Select all visible items',
        category: 'Selection',
        enabled: config.enableSelection && !!config.onSelectAll && !!config.data?.length,
        priority: 70
      },
      {
        id: `table.${tableId}.deselect-all`,
        key: 'Escape',
        action: () => config.onDeselectAll?.(),
        description: 'Clear selection',
        category: 'Selection',
        enabled: config.enableSelection && !!config.onDeselectAll && !!config.selectedItems?.length,
        priority: 70
      },
      {
        id: `table.${tableId}.toggle-selection`,
        key: ' ',
        action: () => {
          const index = config.focusedIndex ?? -1;
          if (index >= 0 && config.data && config.onToggleSelection) {
            config.onToggleSelection(config.data[index], index);
          }
        },
        description: 'Toggle row selection',
        category: 'Selection',
        enabled: config.enableSelection && !!config.onToggleSelection && !!config.data?.length,
        preventDefault: false, // Allow default space behavior in some contexts
        priority: 70
      },
      {
        id: `table.${tableId}.select-row`,
        key: ' ',
        shiftKey: true,
        action: () => {
          const index = config.focusedIndex ?? -1;
          if (index >= 0 && config.data && config.onSelectItem) {
            config.onSelectItem(config.data[index], index);
          }
        },
        description: 'Select row',
        category: 'Selection',
        enabled: config.enableSelection && !!config.onSelectItem && !!config.data?.length,
        priority: 70
      },
      {
        id: `table.${tableId}.invert-selection`,
        key: 'i',
        [commandKey]: true,
        action: () => config.onInvertSelection?.(),
        description: 'Invert selection',
        category: 'Selection',
        enabled: config.enableSelection && !!config.onInvertSelection && !!config.data?.length,
        priority: 70
      },

      // Row expansion
      {
        id: `table.${tableId}.expand-row`,
        key: 'Enter',
        action: () => {
          const index = config.focusedIndex ?? -1;
          if (index >= 0 && config.data && config.onExpandRow) {
            config.onExpandRow(config.data[index], index);
          }
        },
        description: 'Expand/collapse row details',
        category: 'Table',
        enabled: !!config.onExpandRow && !!config.data?.length,
        priority: 70
      },
      {
        id: `table.${tableId}.expand-all`,
        key: 'e',
        [commandKey]: true,
        action: () => config.onExpandAll?.(),
        description: 'Expand all rows',
        category: 'Table',
        enabled: !!config.onExpandAll && !!config.data?.length,
        priority: 70
      },
      {
        id: `table.${tableId}.collapse-all`,
        key: 'e',
        [commandKey]: true,
        shiftKey: true,
        action: () => config.onCollapseAll?.(),
        description: 'Collapse all rows',
        category: 'Table',
        enabled: !!config.onCollapseAll && !!config.data?.length,
        priority: 70
      },

      // Column sorting shortcuts (Ctrl/Cmd + 1-9)
      ...(config.sortableColumns?.slice(0, 9).map((column, index) => ({
        id: `table.${tableId}.sort-${column}`,
        key: (index + 1).toString(),
        [commandKey]: true,
        action: () => config.onSort?.(column, undefined, false),
        description: `Sort by ${column}`,
        category: 'Table',
        enabled: !!config.onSort,
        priority: 70
      } as KeyboardShortcut)) || []),

      // Multi-column sorting (Ctrl/Cmd + Shift + 1-9)
      ...(config.sortableColumns?.slice(0, 9).map((column, index) => ({
        id: `table.${tableId}.sort-multi-${column}`,
        key: (index + 1).toString(),
        [commandKey]: true,
        shiftKey: true,
        action: () => config.onSort?.(column, undefined, true),
        description: `Add ${column} to sort`,
        category: 'Table',
        enabled: !!config.onSort,
        priority: 70
      } as KeyboardShortcut)) || []),

      // View controls
      {
        id: `table.${tableId}.toggle-density`,
        key: 'd',
        [commandKey]: true,
        altKey: true,
        action: () => config.onToggleDensity?.(),
        description: 'Toggle table density',
        category: 'View',
        enabled: !!config.onToggleDensity,
        priority: 70
      },
      {
        id: `table.${tableId}.toggle-columns`,
        key: 'h',
        [commandKey]: true,
        action: () => config.onToggleColumns?.(),
        description: 'Toggle column visibility',
        category: 'View',
        enabled: !!config.onToggleColumns,
        priority: 70
      },
      {
        id: `table.${tableId}.reset-view`,
        key: 'r',
        [commandKey]: true,
        shiftKey: true,
        action: () => config.onResetView?.(),
        description: 'Reset table view',
        category: 'View',
        enabled: !!config.onResetView,
        priority: 70
      },

      // Actions
      {
        id: `table.${tableId}.delete`,
        key: 'Delete',
        action: () => {
          if (config.selectedItems?.length) {
            config.onDelete?.(config.selectedItems);
          }
        },
        description: 'Delete selected items',
        category: 'Table',
        enabled: config.enableActions && !!config.onDelete && !!config.selectedItems?.length,
        priority: 70
      },
      {
        id: `table.${tableId}.edit`,
        key: 'F2',
        action: () => {
          const index = config.focusedIndex ?? -1;
          if (index >= 0 && config.data && config.onEdit) {
            config.onEdit(config.data[index], index);
          }
        },
        description: 'Edit focused item',
        category: 'Table',
        enabled: config.enableActions && !!config.onEdit && !!config.data?.length,
        priority: 70
      },
      {
        id: `table.${tableId}.duplicate`,
        key: 'd',
        [commandKey]: true,
        action: () => {
          if (config.selectedItems?.length) {
            config.onDuplicate?.(config.selectedItems);
          }
        },
        description: 'Duplicate selected items',
        category: 'Table',
        enabled: config.enableActions && !!config.onDuplicate && !!config.selectedItems?.length,
        priority: 70
      },
      {
        id: `table.${tableId}.export`,
        key: 'e',
        [commandKey]: true,
        altKey: true,
        action: () => {
          const items = config.selectedItems?.length ? config.selectedItems : config.data;
          if (items?.length) {
            config.onExport?.(items);
          }
        },
        description: 'Export items',
        category: 'Table',
        enabled: config.enableActions && !!config.onExport && !!config.data?.length,
        priority: 70
      },

      // Search and filter
      {
        id: `table.${tableId}.focus-search`,
        key: 'f',
        [commandKey]: true,
        action: () => config.onFocusSearch?.(),
        description: 'Focus search field',
        category: 'Table',
        enabled: !!config.onFocusSearch,
        priority: 70
      },
      {
        id: `table.${tableId}.clear-filters`,
        key: 'x',
        [commandKey]: true,
        action: () => config.onClearFilters?.(),
        description: 'Clear filters',
        category: 'Table',
        enabled: !!config.onClearFilters,
        priority: 70
      },

      // Pagination
      {
        id: `table.${tableId}.next-page`,
        key: 'ArrowRight',
        [commandKey]: true,
        action: () => {
          if (config.currentPage !== undefined && config.onPageChange) {
            config.onPageChange(config.currentPage + 1);
          }
        },
        description: 'Next page',
        category: 'Table',
        enabled: !!config.onPageChange && config.currentPage !== undefined,
        priority: 70
      },
      {
        id: `table.${tableId}.prev-page`,
        key: 'ArrowLeft',
        [commandKey]: true,
        action: () => {
          if (config.currentPage !== undefined && config.onPageChange && config.currentPage > 0) {
            config.onPageChange(config.currentPage - 1);
          }
        },
        description: 'Previous page',
        category: 'Table',
        enabled: !!config.onPageChange && config.currentPage !== undefined && config.currentPage > 0,
        priority: 70
      }
    ].filter(shortcut => shortcut.enabled !== false);
  }, [
    isEnabled,
    tableId,
    config,
    commandKey,
    navigateVertical,
    navigatePage,
    navigateToEdge
  ]);

  // Register shortcuts
  useEffect(() => {
    if (isEnabled) {
      shortcuts.forEach(shortcut => {
        registerShortcut(shortcut);
      });

      return () => {
        shortcuts.forEach(shortcut => {
          unregisterShortcut(shortcut.id);
        });
      };
    }
  }, [shortcuts, registerShortcut, unregisterShortcut, isEnabled]);

  return {
    shortcuts,
    isEnabled,
    tableId
  };
};