import { useEffect, useCallback } from 'react';

export interface KeyboardShortcut {
  key: string;
  ctrlKey?: boolean;
  metaKey?: boolean;
  shiftKey?: boolean;
  altKey?: boolean;
  action: () => void;
  description: string;
  preventDefault?: boolean;
}

export function useKeyboardShortcuts(
  shortcuts: KeyboardShortcut[],
  enabled: boolean = true
): void {
  const handleKeyDown = useCallback((event: KeyboardEvent) => {
    if (!enabled) return;

    const matchingShortcut = shortcuts.find(shortcut => {
      const keyMatch = shortcut.key.toLowerCase() === event.key.toLowerCase();
      const ctrlMatch = !!shortcut.ctrlKey === event.ctrlKey;
      const metaMatch = !!shortcut.metaKey === event.metaKey;
      const shiftMatch = !!shortcut.shiftKey === event.shiftKey;
      const altMatch = !!shortcut.altKey === event.altKey;

      return keyMatch && ctrlMatch && metaMatch && shiftMatch && altMatch;
    });

    if (matchingShortcut) {
      if (matchingShortcut.preventDefault !== false) {
        event.preventDefault();
        event.stopPropagation();
      }
      matchingShortcut.action();
    }
  }, [shortcuts, enabled]);

  useEffect(() => {
    if (enabled) {
      document.addEventListener('keydown', handleKeyDown);
      
      return () => {
        document.removeEventListener('keydown', handleKeyDown);
      };
    }
  }, [handleKeyDown, enabled]);
}

export function formatShortcut(shortcut: KeyboardShortcut): string {
  const parts: string[] = [];
  
  const isMac = navigator.platform.toUpperCase().indexOf('MAC') >= 0;
  
  if (shortcut.ctrlKey) {
    parts.push(isMac ? '⌃' : 'Ctrl');
  }
  
  if (shortcut.metaKey) {
    parts.push(isMac ? '⌘' : 'Win');
  }
  
  if (shortcut.altKey) {
    parts.push(isMac ? '⌥' : 'Alt');
  }
  
  if (shortcut.shiftKey) {
    parts.push(isMac ? '⇧' : 'Shift');
  }
  
  parts.push(shortcut.key.toUpperCase());
  
  return parts.join(isMac ? '' : '+');
}

export function getCommonShortcuts(): { [key: string]: Omit<KeyboardShortcut, 'action'> } {
  const isMac = navigator.platform.toUpperCase().indexOf('MAC') >= 0;
  
  return {
    escape: {
      key: 'Escape',
      description: 'Close dialog'
    },
    enter: {
      key: 'Enter',
      description: 'Confirm action'
    },
    ctrlEnter: {
      key: 'Enter',
      ctrlKey: !isMac,
      metaKey: isMac,
      description: 'Confirm with force'
    },
    space: {
      key: ' ',
      description: 'Toggle selection'
    },
    delete: {
      key: 'Delete',
      description: 'Delete selected items'
    },
    backspace: {
      key: 'Backspace',
      description: 'Delete selected items'
    },
    ctrlA: {
      key: 'a',
      ctrlKey: !isMac,
      metaKey: isMac,
      description: 'Select all'
    },
    ctrlD: {
      key: 'd',
      ctrlKey: !isMac,
      metaKey: isMac,
      description: 'Deselect all'
    },
    ctrlI: {
      key: 'i',
      ctrlKey: !isMac,
      metaKey: isMac,
      description: 'Invert selection'
    },
    tab: {
      key: 'Tab',
      description: 'Navigate forward'
    },
    shiftTab: {
      key: 'Tab',
      shiftKey: true,
      description: 'Navigate backward'
    },
    arrowUp: {
      key: 'ArrowUp',
      description: 'Move up'
    },
    arrowDown: {
      key: 'ArrowDown',
      description: 'Move down'
    },
    arrowLeft: {
      key: 'ArrowLeft',
      description: 'Move left'
    },
    arrowRight: {
      key: 'ArrowRight',
      description: 'Move right'
    },
    f1: {
      key: 'F1',
      description: 'Show help'
    },
    ctrlZ: {
      key: 'z',
      ctrlKey: !isMac,
      metaKey: isMac,
      description: 'Undo'
    },
    ctrlY: {
      key: 'y',
      ctrlKey: !isMac,
      metaKey: isMac,
      description: 'Redo'
    }
  };
}