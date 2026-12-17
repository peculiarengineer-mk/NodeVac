import React, { createContext, useContext, useCallback, useEffect, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useTheme } from './ThemeContext';

export interface KeyboardShortcut {
  id: string;
  key: string;
  ctrlKey?: boolean;
  metaKey?: boolean;
  shiftKey?: boolean;
  altKey?: boolean;
  action: () => void;
  description: string;
  category: string;
  scope?: 'global' | 'component';
  enabled?: boolean;
  preventDefault?: boolean;
  priority?: number;
}

export interface ShortcutGroup {
  category: string;
  shortcuts: KeyboardShortcut[];
}

interface KeyboardShortcutsContextType {
  shortcuts: KeyboardShortcut[];
  registerShortcut: (shortcut: KeyboardShortcut) => void;
  unregisterShortcut: (id: string) => void;
  enableShortcut: (id: string) => void;
  disableShortcut: (id: string) => void;
  getShortcutsByCategory: () => ShortcutGroup[];
  isShortcutsHelpOpen: boolean;
  openShortcutsHelp: () => void;
  closeShortcutsHelp: () => void;
  formatShortcutKey: (shortcut: KeyboardShortcut) => string;
  isEnabled: boolean;
  setEnabled: (enabled: boolean) => void;
}

const KeyboardShortcutsContext = createContext<KeyboardShortcutsContextType | undefined>(undefined);

export const useKeyboardShortcuts = () => {
  const context = useContext(KeyboardShortcutsContext);
  if (!context) {
    throw new Error('useKeyboardShortcuts must be used within KeyboardShortcutsProvider');
  }
  return context;
};

interface KeyboardShortcutsProviderProps {
  children: React.ReactNode;
}

export const KeyboardShortcutsProvider: React.FC<KeyboardShortcutsProviderProps> = ({ children }) => {
  const [shortcuts, setShortcuts] = useState<KeyboardShortcut[]>([]);
  const [isShortcutsHelpOpen, setIsShortcutsHelpOpen] = useState(false);
  const [isEnabled, setIsEnabled] = useState(true);
  const navigate = useNavigate();
  const location = useLocation();
  const { toggleTheme } = useTheme();

  // Detect OS for keyboard shortcuts
  const isMac = navigator.platform.toUpperCase().indexOf('MAC') >= 0;
  const commandKey = isMac ? 'metaKey' : 'ctrlKey';
  const commandSymbol = isMac ? '⌘' : 'Ctrl';

  const registerShortcut = useCallback((shortcut: KeyboardShortcut) => {
    setShortcuts(prev => {
      // Remove existing shortcut with same ID
      const filtered = prev.filter(s => s.id !== shortcut.id);
      // Add new shortcut and sort by priority
      return [...filtered, shortcut].sort((a, b) => (b.priority || 0) - (a.priority || 0));
    });
  }, []);

  const unregisterShortcut = useCallback((id: string) => {
    setShortcuts(prev => prev.filter(s => s.id !== id));
  }, []);

  const enableShortcut = useCallback((id: string) => {
    setShortcuts(prev => prev.map(s => 
      s.id === id ? { ...s, enabled: true } : s
    ));
  }, []);

  const disableShortcut = useCallback((id: string) => {
    setShortcuts(prev => prev.map(s => 
      s.id === id ? { ...s, enabled: false } : s
    ));
  }, []);

  const getShortcutsByCategory = useCallback((): ShortcutGroup[] => {
    const groups: Record<string, KeyboardShortcut[]> = {};
    
    shortcuts
      .filter(s => s.enabled !== false)
      .forEach(shortcut => {
        if (!groups[shortcut.category]) {
          groups[shortcut.category] = [];
        }
        groups[shortcut.category].push(shortcut);
      });

    return Object.entries(groups)
      .map(([category, shortcuts]) => ({ category, shortcuts }))
      .sort((a, b) => {
        const order = ['Global', 'Navigation', 'Scanner', 'Table', 'Selection', 'View'];
        return order.indexOf(a.category) - order.indexOf(b.category);
      });
  }, [shortcuts]);

  const formatShortcutKey = useCallback((shortcut: KeyboardShortcut): string => {
    const parts: string[] = [];
    
    if (shortcut.ctrlKey && !isMac) parts.push('Ctrl');
    if (shortcut.metaKey && isMac) parts.push('⌘');
    if (shortcut.metaKey && !isMac) parts.push('Win');
    if (shortcut.altKey) parts.push(isMac ? '⌥' : 'Alt');
    if (shortcut.shiftKey) parts.push(isMac ? '⇧' : 'Shift');
    
    // Format key name
    let keyName = shortcut.key;
    if (keyName === ' ') keyName = 'Space';
    if (keyName === 'Escape') keyName = 'Esc';
    if (keyName === 'ArrowUp') keyName = '↑';
    if (keyName === 'ArrowDown') keyName = '↓';
    if (keyName === 'ArrowLeft') keyName = '←';
    if (keyName === 'ArrowRight') keyName = '→';
    if (keyName === 'Enter') keyName = '⏎';
    if (keyName === 'Tab') keyName = '⇥';
    if (keyName === 'Delete') keyName = '⌦';
    if (keyName === 'Backspace') keyName = '⌫';
    
    parts.push(keyName.charAt(0).toUpperCase() + keyName.slice(1).toLowerCase());
    
    return parts.join(isMac ? '' : '+');
  }, [isMac]);

  const openShortcutsHelp = useCallback(() => {
    setIsShortcutsHelpOpen(true);
  }, []);

  const closeShortcutsHelp = useCallback(() => {
    setIsShortcutsHelpOpen(false);
  }, []);

  // Handle keyboard events
  const handleKeyDown = useCallback((event: KeyboardEvent) => {
    if (!isEnabled) return;

    // Don't interfere with input fields unless specifically allowed
    const target = event.target as HTMLElement;
    const isInputElement = target.tagName === 'INPUT' || 
                          target.tagName === 'TEXTAREA' || 
                          target.isContentEditable;

    // Find matching shortcuts (prioritized by registration order)
    const matchingShortcuts = shortcuts.filter(shortcut => {
      if (shortcut.enabled === false) return false;
      
      const keyMatch = shortcut.key.toLowerCase() === event.key.toLowerCase();
      const ctrlMatch = !!shortcut.ctrlKey === event.ctrlKey;
      const metaMatch = !!shortcut.metaKey === event.metaKey;
      const shiftMatch = !!shortcut.shiftKey === event.shiftKey;
      const altMatch = !!shortcut.altKey === event.altKey;

      return keyMatch && ctrlMatch && metaMatch && shiftMatch && altMatch;
    });

    for (const shortcut of matchingShortcuts) {
      // Check if shortcut can run in current context
      if (isInputElement && shortcut.scope !== 'global') {
        continue;
      }

      // Execute the shortcut action
      if (shortcut.preventDefault !== false) {
        event.preventDefault();
        event.stopPropagation();
      }
      
      try {
        shortcut.action();
        break; // Only execute the first matching shortcut
      } catch (error) {
        console.error('Error executing keyboard shortcut:', error);
      }
    }
  }, [shortcuts, isEnabled]);

  // Register global keyboard event listener
  useEffect(() => {
    if (isEnabled) {
      document.addEventListener('keydown', handleKeyDown, true);
      return () => document.removeEventListener('keydown', handleKeyDown, true);
    }
  }, [handleKeyDown, isEnabled]);

  // Register built-in global shortcuts
  useEffect(() => {
    const globalShortcuts: KeyboardShortcut[] = [
      // Global application shortcuts
      // Command palette shortcut is now registered by CommandPaletteContext
      {
        id: 'global.toggle-sidebar',
        key: 'b',
        [commandKey]: true,
        action: () => {
          // TODO: Toggle sidebar
          console.log('Toggle sidebar shortcut');
        },
        description: 'Toggle sidebar',
        category: 'Global',
        scope: 'global',
        priority: 100
      },
      {
        id: 'global.shortcuts-help',
        key: '/',
        [commandKey]: true,
        action: openShortcutsHelp,
        description: 'Show keyboard shortcuts',
        category: 'Global',
        scope: 'global',
        priority: 100
      },
      {
        id: 'global.settings',
        key: ',',
        [commandKey]: true,
        action: () => navigate('/settings'),
        description: 'Open settings',
        category: 'Global',
        scope: 'global',
        priority: 100
      },
      {
        id: 'global.toggle-theme',
        key: 't',
        [commandKey]: true,
        shiftKey: true,
        action: toggleTheme,
        description: 'Toggle theme',
        category: 'Global',
        scope: 'global',
        priority: 100
      },
      {
        id: 'global.new-scan',
        key: 'n',
        [commandKey]: true,
        action: () => navigate('/scanner'),
        description: 'New scan',
        category: 'Global',
        scope: 'global',
        priority: 100
      },
      {
        id: 'global.focus-search',
        key: 'f',
        [commandKey]: true,
        action: () => {
          const searchInput = document.querySelector('input[type="search"], input[placeholder*="search" i], input[placeholder*="filter" i]') as HTMLInputElement;
          if (searchInput) {
            searchInput.focus();
            searchInput.select();
          }
        },
        description: 'Focus search',
        category: 'Global',
        scope: 'global',
        priority: 100
      },
      {
        id: 'global.escape',
        key: 'Escape',
        action: () => {
          // Close modals, cancel operations
          if (isShortcutsHelpOpen) {
            closeShortcutsHelp();
            return;
          }
          
          // Find and close any open modals
          const modal = document.querySelector('[role="dialog"], .modal, [data-modal="true"]');
          if (modal) {
            const closeButton = modal.querySelector('[aria-label*="close" i], [data-close], .close');
            if (closeButton instanceof HTMLButtonElement) {
              closeButton.click();
            }
          }
        },
        description: 'Close modals/cancel operations',
        category: 'Global',
        scope: 'global',
        priority: 100
      },

      // Navigation shortcuts
      {
        id: 'nav.dashboard',
        key: '1',
        [commandKey]: true,
        action: () => navigate('/dashboard'),
        description: 'Go to Dashboard',
        category: 'Navigation',
        scope: 'global',
        priority: 90
      },
      {
        id: 'nav.scanner',
        key: '2',
        [commandKey]: true,
        action: () => navigate('/scanner'),
        description: 'Go to Scanner',
        category: 'Navigation',
        scope: 'global',
        priority: 90
      },
      {
        id: 'nav.deletion',
        key: '3',
        [commandKey]: true,
        action: () => navigate('/deletion'),
        description: 'Go to Deletion',
        category: 'Navigation',
        scope: 'global',
        priority: 90
      },
      {
        id: 'nav.persistence',
        key: '4',
        [commandKey]: true,
        action: () => navigate('/persistence'),
        description: 'Go to Persistence',
        category: 'Navigation',
        scope: 'global',
        priority: 90
      },
      {
        id: 'nav.settings',
        key: '5',
        [commandKey]: true,
        action: () => navigate('/settings'),
        description: 'Go to Settings',
        category: 'Navigation',
        scope: 'global',
        priority: 90
      },
      {
        id: 'nav.history-back',
        key: 'ArrowLeft',
        altKey: true,
        action: () => window.history.back(),
        description: 'Navigate back',
        category: 'Navigation',
        scope: 'global',
        priority: 90
      },
      {
        id: 'nav.history-forward',
        key: 'ArrowRight',
        altKey: true,
        action: () => window.history.forward(),
        description: 'Navigate forward',
        category: 'Navigation',
        scope: 'global',
        priority: 90
      }
    ];

    // Register all global shortcuts
    globalShortcuts.forEach(shortcut => {
      registerShortcut(shortcut);
    });

    // Cleanup on unmount
    return () => {
      globalShortcuts.forEach(shortcut => {
        unregisterShortcut(shortcut.id);
      });
    };
  }, [registerShortcut, unregisterShortcut, commandKey, navigate, toggleTheme, openShortcutsHelp, closeShortcutsHelp, isShortcutsHelpOpen]);

  const value: KeyboardShortcutsContextType = {
    shortcuts,
    registerShortcut,
    unregisterShortcut,
    enableShortcut,
    disableShortcut,
    getShortcutsByCategory,
    isShortcutsHelpOpen,
    openShortcutsHelp,
    closeShortcutsHelp,
    formatShortcutKey,
    isEnabled,
    setEnabled: setIsEnabled
  };

  return (
    <KeyboardShortcutsContext.Provider value={value}>
      {children}
    </KeyboardShortcutsContext.Provider>
  );
};