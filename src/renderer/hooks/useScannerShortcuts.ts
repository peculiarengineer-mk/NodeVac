import { useEffect, useMemo } from 'react';
import { useKeyboardShortcuts, KeyboardShortcut } from '../contexts/KeyboardShortcutsContext';
import { useLocation } from 'react-router-dom';

interface ScannerShortcutsConfig {
  onStartScan?: () => void;
  onQuickScan?: () => void;
  onPauseScan?: () => void;
  onResumeScan?: () => void;
  onCancelScan?: () => void;
  onSelectAll?: () => void;
  onDeselectAll?: () => void;
  onDeleteSelected?: () => void;
  onToggleSelection?: (id?: string) => void;
  onExpandAll?: () => void;
  onCollapseAll?: () => void;
  onFocusPath?: () => void;
  onClearResults?: () => void;
  onExportResults?: () => void;
  onRefreshResults?: () => void;
  isScanning?: boolean;
  isPaused?: boolean;
  hasResults?: boolean;
  selectedCount?: number;
  totalCount?: number;
}

export const useScannerShortcuts = (config: ScannerShortcutsConfig) => {
  const { registerShortcut, unregisterShortcut } = useKeyboardShortcuts();
  const location = useLocation();

  // Detect OS for keyboard shortcuts
  const isMac = navigator.platform.toUpperCase().indexOf('MAC') >= 0;
  const commandKey = isMac ? 'metaKey' : 'ctrlKey';

  // Check if we're on scanner page
  const isOnScannerPage = location.pathname.startsWith('/scanner');

  const shortcuts: KeyboardShortcut[] = useMemo(() => [
    // Scan control shortcuts
    {
      id: 'scanner.start-scan',
      key: 'Enter',
      action: () => config.onStartScan?.(),
      description: 'Start scan',
      category: 'Scanner',
      enabled: !config.isScanning && !!config.onStartScan,
      priority: 80
    },
    {
      id: 'scanner.quick-scan',
      key: 'Enter',
      [commandKey]: true,
      action: () => config.onQuickScan?.(),
      description: 'Quick scan with defaults',
      category: 'Scanner',
      enabled: !config.isScanning && !!config.onQuickScan,
      priority: 80
    },
    {
      id: 'scanner.pause-resume',
      key: ' ',
      action: () => {
        if (config.isScanning) {
          if (config.isPaused) {
            config.onResumeScan?.();
          } else {
            config.onPauseScan?.();
          }
        }
      },
      description: config.isPaused ? 'Resume scan' : 'Pause scan',
      category: 'Scanner',
      enabled: config.isScanning && (!!config.onPauseScan || !!config.onResumeScan),
      priority: 80
    },
    {
      id: 'scanner.cancel-scan',
      key: 'Escape',
      action: () => config.onCancelScan?.(),
      description: 'Cancel scan',
      category: 'Scanner',
      enabled: config.isScanning && !!config.onCancelScan,
      priority: 90 // Higher priority than global escape
    },

    // Selection shortcuts
    {
      id: 'scanner.select-all',
      key: 'a',
      [commandKey]: true,
      action: () => config.onSelectAll?.(),
      description: 'Select all results',
      category: 'Scanner',
      enabled: config.hasResults && !!config.onSelectAll,
      priority: 80
    },
    {
      id: 'scanner.deselect-all',
      key: 'd',
      [commandKey]: true,
      action: () => config.onDeselectAll?.(),
      description: 'Deselect all',
      category: 'Scanner',
      enabled: (config.selectedCount || 0) > 0 && !!config.onDeselectAll,
      priority: 80
    },
    {
      id: 'scanner.invert-selection',
      key: 'i',
      [commandKey]: true,
      action: () => {
        // Toggle selection for all items
        if (config.selectedCount === config.totalCount) {
          config.onDeselectAll?.();
        } else if (config.selectedCount === 0) {
          config.onSelectAll?.();
        } else {
          // This would require a more complex implementation
          console.log('Invert selection not implemented yet');
        }
      },
      description: 'Invert selection',
      category: 'Scanner',
      enabled: config.hasResults && !!config.onSelectAll && !!config.onDeselectAll,
      priority: 80
    },

    // Result actions
    {
      id: 'scanner.delete-selected',
      key: 'Delete',
      action: () => config.onDeleteSelected?.(),
      description: 'Delete selected items',
      category: 'Scanner',
      enabled: (config.selectedCount || 0) > 0 && !!config.onDeleteSelected,
      priority: 80
    },
    {
      id: 'scanner.delete-selected-backspace',
      key: 'Backspace',
      action: () => config.onDeleteSelected?.(),
      description: 'Delete selected items',
      category: 'Scanner',
      enabled: (config.selectedCount || 0) > 0 && !!config.onDeleteSelected,
      priority: 80
    },

    // View shortcuts
    {
      id: 'scanner.expand-all',
      key: 'e',
      [commandKey]: true,
      action: () => config.onExpandAll?.(),
      description: 'Expand all rows',
      category: 'Scanner',
      enabled: config.hasResults && !!config.onExpandAll,
      priority: 80
    },
    {
      id: 'scanner.collapse-all',
      key: 'e',
      [commandKey]: true,
      shiftKey: true,
      action: () => config.onCollapseAll?.(),
      description: 'Collapse all rows',
      category: 'Scanner',
      enabled: config.hasResults && !!config.onCollapseAll,
      priority: 80
    },

    // Navigation shortcuts
    {
      id: 'scanner.focus-path',
      key: 'p',
      [commandKey]: true,
      action: () => config.onFocusPath?.(),
      description: 'Focus path input',
      category: 'Scanner',
      enabled: !!config.onFocusPath,
      priority: 80
    },

    // Results management
    {
      id: 'scanner.clear-results',
      key: 'c',
      [commandKey]: true,
      shiftKey: true,
      action: () => config.onClearResults?.(),
      description: 'Clear results',
      category: 'Scanner',
      enabled: config.hasResults && !!config.onClearResults,
      priority: 80
    },
    {
      id: 'scanner.export-results',
      key: 's',
      [commandKey]: true,
      shiftKey: true,
      action: () => config.onExportResults?.(),
      description: 'Export results',
      category: 'Scanner',
      enabled: config.hasResults && !!config.onExportResults,
      priority: 80
    },
    {
      id: 'scanner.refresh-results',
      key: 'r',
      [commandKey]: true,
      action: () => config.onRefreshResults?.(),
      description: 'Refresh results',
      category: 'Scanner',
      enabled: config.hasResults && !!config.onRefreshResults,
      priority: 80
    }
  ], [
    config,
    commandKey,
    isMac
  ]);

  // Register/unregister shortcuts based on scanner page
  useEffect(() => {
    if (isOnScannerPage) {
      shortcuts.forEach(shortcut => {
        registerShortcut(shortcut);
      });

      return () => {
        shortcuts.forEach(shortcut => {
          unregisterShortcut(shortcut.id);
        });
      };
    }
  }, [isOnScannerPage, shortcuts, registerShortcut, unregisterShortcut]);

  return {
    shortcuts: isOnScannerPage ? shortcuts.filter(s => s.enabled !== false) : [],
    isActive: isOnScannerPage
  };
};