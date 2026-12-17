import { useEffect, useCallback } from 'react';
import { SortColumn } from '../types';

interface UseTableKeyboardShortcutsProps {
  onSort: (column: SortColumn, multiColumn?: boolean) => void;
  onToggleDensity: () => void;
  onSelectAll: () => void;
  onClearSelection: () => void;
  onInvertSelection?: () => void;
  onExpandAll: () => void;
  onCollapseAll: () => void;
  onFocusSearch?: () => void;
  onShowHelp?: () => void;
  selectedCount: number;
  totalCount: number;
}

export const useTableKeyboardShortcuts = ({
  onSort,
  onToggleDensity,
  onSelectAll,
  onClearSelection,
  onInvertSelection,
  onExpandAll,
  onCollapseAll,
  onFocusSearch,
  onShowHelp,
  selectedCount,
  totalCount,
}: UseTableKeyboardShortcutsProps) => {
  const handleKeyDown = useCallback((event: KeyboardEvent) => {
    // Don't interfere with input fields
    if (
      event.target instanceof HTMLInputElement ||
      event.target instanceof HTMLTextAreaElement ||
      (event.target as HTMLElement)?.isContentEditable
    ) {
      return;
    }

    const { key, ctrlKey, metaKey, shiftKey, altKey } = event;
    const isModifier = ctrlKey || metaKey;

    switch (key) {
      // Selection shortcuts
      case 'a':
        if (isModifier) {
          event.preventDefault();
          if (shiftKey && onInvertSelection) {
            onInvertSelection();
          } else {
            onSelectAll();
          }
        }
        break;

      case 'Escape':
        if (selectedCount > 0) {
          event.preventDefault();
          onClearSelection();
        }
        break;

      // Sorting shortcuts
      case '1':
        if (isModifier) {
          event.preventDefault();
          onSort('project', shiftKey);
        }
        break;

      case '2':
        if (isModifier) {
          event.preventDefault();
          onSort('path', shiftKey);
        }
        break;

      case '3':
        if (isModifier) {
          event.preventDefault();
          onSort('size', shiftKey);
        }
        break;

      case '4':
        if (isModifier) {
          event.preventDefault();
          onSort('lastModified', shiftKey);
        }
        break;

      // View shortcuts
      case 'd':
        if (isModifier && altKey) {
          event.preventDefault();
          onToggleDensity();
        }
        break;

      // Expansion shortcuts
      case 'e':
        if (isModifier) {
          event.preventDefault();
          if (shiftKey) {
            onCollapseAll();
          } else {
            onExpandAll();
          }
        }
        break;

      // Search shortcut
      case 'f':
        if (isModifier && onFocusSearch) {
          event.preventDefault();
          onFocusSearch();
        }
        break;

      // Help shortcut
      case '?':
      case '/':
        if (!isModifier && key === '?' && onShowHelp) {
          event.preventDefault();
          onShowHelp();
        }
        break;
    }
  }, [
    onSort,
    onToggleDensity,
    onSelectAll,
    onClearSelection,
    onInvertSelection,
    onExpandAll,
    onCollapseAll,
    onFocusSearch,
    onShowHelp,
    selectedCount,
  ]);

  useEffect(() => {
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown]);

  // Return categorized keyboard shortcut info for help
  return {
    shortcuts: [
      { key: 'Ctrl/Cmd + A', description: 'Select all items', category: 'Selection' },
      { key: 'Ctrl/Cmd + Shift + A', description: 'Invert selection', category: 'Selection' },
      { key: 'Escape', description: 'Clear selection', category: 'Selection' },
      { key: 'Ctrl/Cmd + 1', description: 'Sort by project', category: 'Sorting' },
      { key: 'Ctrl/Cmd + 2', description: 'Sort by path', category: 'Sorting' },
      { key: 'Ctrl/Cmd + 3', description: 'Sort by size', category: 'Sorting' },
      { key: 'Ctrl/Cmd + 4', description: 'Sort by last modified', category: 'Sorting' },
      { key: 'Ctrl/Cmd + Shift + [1-4]', description: 'Add to multi-column sort', category: 'Sorting' },
      { key: 'Ctrl/Cmd + E', description: 'Expand all rows', category: 'View' },
      { key: 'Ctrl/Cmd + Shift + E', description: 'Collapse all rows', category: 'View' },
      { key: 'Ctrl/Cmd + Alt + D', description: 'Toggle table density', category: 'View' },
      { key: 'Ctrl/Cmd + F', description: 'Focus search field', category: 'Navigation' },
      { key: 'Tab', description: 'Navigate between controls', category: 'Navigation' },
      { key: 'Space/Enter', description: 'Activate focused control', category: 'Navigation' },
      { key: '?', description: 'Show this help dialog', category: 'General' },
    ],
  };
};