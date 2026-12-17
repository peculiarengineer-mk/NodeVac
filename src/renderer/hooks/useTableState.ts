import { useState, useCallback, useEffect, useMemo } from 'react';
import { 
  NodeModulesEntry, 
  SortConfig, 
  SizeFilter, 
  TableDensity, 
  ColumnConfig, 
  TablePreferences,
  SortColumn,
  SortDirection 
} from '../types';

const STORAGE_KEY = 'nodeavac-table-preferences';

// Default column configurations
const DEFAULT_COLUMNS: ColumnConfig[] = [
  { key: 'select', label: '', visible: true, width: 60, pinned: true, order: 0 },
  { key: 'project', label: 'Project', visible: true, width: 300, pinned: false, order: 1 },
  { key: 'path', label: 'Path', visible: true, width: 200, pinned: false, order: 2 },
  { key: 'size', label: 'Size', visible: true, width: 120, pinned: false, order: 3 },
  { key: 'lastModified', label: 'Modified', visible: true, width: 150, pinned: false, order: 4 },
  { key: 'actions', label: 'Actions', visible: true, width: 100, pinned: false, order: 5 },
];

// Default preferences
const DEFAULT_PREFERENCES: TablePreferences = {
  sortConfigs: [{ column: 'size', direction: 'desc', priority: 0 }],
  sizeFilter: { preset: 'all' },
  density: 'comfortable',
  columns: DEFAULT_COLUMNS,
  expandedRows: new Set(),
};

export const useTableState = (entries: NodeModulesEntry[]) => {
  // Load preferences from localStorage
  const [preferences, setPreferences] = useState<TablePreferences>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        return {
          ...DEFAULT_PREFERENCES,
          ...parsed,
          expandedRows: new Set(parsed.expandedRows || []), // Convert array back to Set
        };
      }
    } catch (error) {
      console.warn('Failed to load table preferences:', error);
    }
    return DEFAULT_PREFERENCES;
  });

  // Save preferences to localStorage
  const savePreferences = useCallback((newPreferences: TablePreferences) => {
    try {
      const toSave = {
        ...newPreferences,
        expandedRows: Array.from(newPreferences.expandedRows), // Convert Set to array for storage
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(toSave));
      setPreferences(newPreferences);
    } catch (error) {
      console.warn('Failed to save table preferences:', error);
    }
  }, []);

  // Sorting
  const updateSort = useCallback((column: SortColumn, multiColumn = false) => {
    setPreferences(prev => {
      let newSortConfigs: SortConfig[];
      
      if (multiColumn) {
        // Multi-column sorting with Shift+Click
        const existingIndex = prev.sortConfigs.findIndex(config => config.column === column);
        
        if (existingIndex >= 0) {
          // Toggle direction or remove
          const existing = prev.sortConfigs[existingIndex];
          if (existing.direction === 'desc') {
            newSortConfigs = prev.sortConfigs.map((config, index) =>
              index === existingIndex ? { ...config, direction: 'asc' } : config
            );
          } else {
            // Remove this sort config
            newSortConfigs = prev.sortConfigs
              .filter((_, index) => index !== existingIndex)
              .map((config, index) => ({ ...config, priority: index }));
          }
        } else {
          // Add new sort config
          newSortConfigs = [
            ...prev.sortConfigs,
            { column, direction: 'desc', priority: prev.sortConfigs.length }
          ];
        }
      } else {
        // Single column sorting
        const existing = prev.sortConfigs.find(config => config.column === column);
        const direction: SortDirection = existing?.direction === 'desc' ? 'asc' : 'desc';
        newSortConfigs = [{ column, direction, priority: 0 }];
      }
      
      const updated = { ...prev, sortConfigs: newSortConfigs };
      savePreferences(updated);
      return updated;
    });
  }, [savePreferences]);

  // Size filtering
  const updateSizeFilter = useCallback((filter: SizeFilter) => {
    setPreferences(prev => {
      const updated = { ...prev, sizeFilter: filter };
      savePreferences(updated);
      return updated;
    });
  }, [savePreferences]);

  // Density
  const updateDensity = useCallback((density: TableDensity) => {
    setPreferences(prev => {
      const updated = { ...prev, density };
      savePreferences(updated);
      return updated;
    });
  }, [savePreferences]);

  // Column management
  const updateColumns = useCallback((columns: ColumnConfig[]) => {
    setPreferences(prev => {
      const updated = { ...prev, columns };
      savePreferences(updated);
      return updated;
    });
  }, [savePreferences]);

  const toggleColumnVisibility = useCallback((columnKey: string) => {
    setPreferences(prev => {
      const updated = {
        ...prev,
        columns: prev.columns.map(col =>
          col.key === columnKey ? { ...col, visible: !col.visible } : col
        ),
      };
      savePreferences(updated);
      return updated;
    });
  }, [savePreferences]);

  // Row expansion
  const toggleRowExpansion = useCallback((path: string) => {
    setPreferences(prev => {
      const newExpandedRows = new Set(prev.expandedRows);
      if (newExpandedRows.has(path)) {
        newExpandedRows.delete(path);
      } else {
        newExpandedRows.add(path);
      }
      
      const updated = { ...prev, expandedRows: newExpandedRows };
      savePreferences(updated);
      return updated;
    });
  }, [savePreferences]);

  const expandAll = useCallback(() => {
    setPreferences(prev => {
      const updated = {
        ...prev,
        expandedRows: new Set(entries.map(entry => entry.path)),
      };
      savePreferences(updated);
      return updated;
    });
  }, [entries, savePreferences]);

  const collapseAll = useCallback(() => {
    setPreferences(prev => {
      const updated = { ...prev, expandedRows: new Set() };
      savePreferences(updated);
      return updated;
    });
  }, [savePreferences]);

  // Filtered and sorted entries
  const processedEntries = useMemo(() => {
    let filtered = entries;

    // Apply size filter
    const { sizeFilter } = preferences;
    if (sizeFilter.preset !== 'all') {
      switch (sizeFilter.preset) {
        case 'large':
          filtered = entries.filter(entry => entry.sizeBytes > 500 * 1024 * 1024); // >500MB
          break;
        case 'huge':
          filtered = entries.filter(entry => entry.sizeBytes > 1024 * 1024 * 1024); // >1GB
          break;
        case 'custom':
          if (sizeFilter.minSize !== undefined || sizeFilter.maxSize !== undefined) {
            filtered = entries.filter(entry => {
              if (sizeFilter.minSize !== undefined && entry.sizeBytes < sizeFilter.minSize) {
                return false;
              }
              if (sizeFilter.maxSize !== undefined && entry.sizeBytes > sizeFilter.maxSize) {
                return false;
              }
              return true;
            });
          }
          break;
      }
    }

    // Apply sorting
    const sorted = [...filtered].sort((a, b) => {
      for (const sortConfig of preferences.sortConfigs) {
        let comparison = 0;
        
        switch (sortConfig.column) {
          case 'size':
            comparison = a.sizeBytes - b.sizeBytes;
            break;
          case 'path':
            comparison = a.path.localeCompare(b.path);
            break;
          case 'project':
            comparison = a.projectPath.localeCompare(b.projectPath);
            break;
          case 'lastModified':
            comparison = a.mtimeMs - b.mtimeMs;
            break;
        }
        
        if (comparison !== 0) {
          return sortConfig.direction === 'asc' ? comparison : -comparison;
        }
      }
      
      // Stable sort: use path as fallback
      return a.path.localeCompare(b.path);
    });

    return sorted;
  }, [entries, preferences.sizeFilter, preferences.sortConfigs]);

  // Reset preferences
  const resetPreferences = useCallback(() => {
    localStorage.removeItem(STORAGE_KEY);
    setPreferences(DEFAULT_PREFERENCES);
  }, []);

  return {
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
  };
};