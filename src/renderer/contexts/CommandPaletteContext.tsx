import React, { createContext, useContext, useState, useCallback, useEffect, useMemo } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useTheme } from './ThemeContext';
import { useKeyboardShortcuts } from './KeyboardShortcutsContext';

export interface Command {
  id: string;
  label: string;
  description?: string;
  icon?: React.ComponentType<any>;
  category: 'navigation' | 'action' | 'search' | 'recent' | 'settings' | 'help';
  action: () => void | Promise<void>;
  keywords?: string[];
  shortcut?: string;
  enabled?: boolean;
  hidden?: boolean;
  priority?: number;
}

interface CommandPaletteContextType {
  isOpen: boolean;
  openPalette: () => void;
  closePalette: () => void;
  togglePalette: () => void;
  commands: Command[];
  registerCommand: (command: Command) => void;
  unregisterCommand: (id: string) => void;
  executeCommand: (id: string) => void;
  recentCommands: Command[];
  addToRecent: (command: Command) => void;
  searchCommands: (query: string) => Command[];
}

const CommandPaletteContext = createContext<CommandPaletteContextType | undefined>(undefined);

export const useCommandPalette = () => {
  const context = useContext(CommandPaletteContext);
  if (!context) {
    throw new Error('useCommandPalette must be used within CommandPaletteProvider');
  }
  return context;
};

interface CommandPaletteProviderProps {
  children: React.ReactNode;
}

const MAX_RECENT_COMMANDS = 5;

export const CommandPaletteProvider: React.FC<CommandPaletteProviderProps> = ({ children }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [commands, setCommands] = useState<Command[]>([]);
  const [recentCommandIds, setRecentCommandIds] = useState<string[]>(() => {
    const saved = localStorage.getItem('command-palette-recent');
    return saved ? JSON.parse(saved) : [];
  });
  
  const navigate = useNavigate();
  const location = useLocation();
  const { theme, toggleTheme } = useTheme();
  const { registerShortcut, unregisterShortcut, openShortcutsHelp } = useKeyboardShortcuts();

  // Detect OS for keyboard shortcuts
  const isMac = navigator.platform.toUpperCase().indexOf('MAC') >= 0;
  const commandKey = isMac ? 'metaKey' : 'ctrlKey';
  const commandSymbol = isMac ? '⌘' : 'Ctrl';

  const openPalette = useCallback(() => {
    setIsOpen(true);
  }, []);

  const closePalette = useCallback(() => {
    setIsOpen(false);
  }, []);

  const togglePalette = useCallback(() => {
    setIsOpen(prev => !prev);
  }, []);

  const registerCommand = useCallback((command: Command) => {
    setCommands(prev => {
      const filtered = prev.filter(c => c.id !== command.id);
      return [...filtered, command].sort((a, b) => (b.priority || 0) - (a.priority || 0));
    });
  }, []);

  const unregisterCommand = useCallback((id: string) => {
    setCommands(prev => prev.filter(c => c.id !== id));
  }, []);

  const addToRecent = useCallback((command: Command) => {
    setRecentCommandIds(prev => {
      const filtered = prev.filter(id => id !== command.id);
      const updated = [command.id, ...filtered].slice(0, MAX_RECENT_COMMANDS);
      localStorage.setItem('command-palette-recent', JSON.stringify(updated));
      return updated;
    });
  }, []);

  const executeCommand = useCallback(async (id: string) => {
    const command = commands.find(c => c.id === id);
    if (command && command.enabled !== false) {
      try {
        await command.action();
        addToRecent(command);
        closePalette();
      } catch (error) {
        console.error('Error executing command:', error);
      }
    }
  }, [commands, addToRecent, closePalette]);

  const recentCommands = useMemo(() => {
    return recentCommandIds
      .map(id => commands.find(c => c.id === id))
      .filter(Boolean) as Command[];
  }, [recentCommandIds, commands]);

  const searchCommands = useCallback((query: string) => {
    if (!query) {
      return commands.filter(c => !c.hidden && c.enabled !== false);
    }

    const lowerQuery = query.toLowerCase();
    
    return commands
      .filter(c => !c.hidden && c.enabled !== false)
      .filter(command => {
        const inLabel = command.label.toLowerCase().includes(lowerQuery);
        const inDescription = command.description?.toLowerCase().includes(lowerQuery);
        const inKeywords = command.keywords?.some(k => k.toLowerCase().includes(lowerQuery));
        const inCategory = command.category.toLowerCase().includes(lowerQuery);
        
        return inLabel || inDescription || inKeywords || inCategory;
      })
      .sort((a, b) => {
        // Prioritize exact matches
        const aExact = a.label.toLowerCase() === lowerQuery;
        const bExact = b.label.toLowerCase() === lowerQuery;
        if (aExact && !bExact) return -1;
        if (!aExact && bExact) return 1;
        
        // Then prioritize by priority
        return (b.priority || 0) - (a.priority || 0);
      });
  }, [commands]);

  // Register command palette shortcut
  useEffect(() => {
    const shortcut = {
      id: 'command-palette.toggle',
      key: 'k',
      [commandKey]: true,
      action: togglePalette,
      description: 'Open command palette',
      category: 'Global',
      scope: 'global' as const,
      priority: 100
    };

    registerShortcut(shortcut);
    return () => unregisterShortcut('command-palette.toggle');
  }, [registerShortcut, unregisterShortcut, togglePalette, commandKey]);

  // Register built-in commands
  useEffect(() => {
    const builtInCommands: Command[] = [
      // Navigation commands
      {
        id: 'nav.dashboard',
        label: 'Go to Dashboard',
        description: 'Navigate to the dashboard',
        category: 'navigation',
        action: () => navigate('/dashboard'),
        keywords: ['home', 'overview', 'stats'],
        shortcut: `${commandSymbol}+1`,
        priority: 90
      },
      {
        id: 'nav.scanner',
        label: 'Go to Scanner',
        description: 'Navigate to the scanner page',
        category: 'navigation',
        action: () => navigate('/scanner'),
        keywords: ['scan', 'find', 'search'],
        shortcut: `${commandSymbol}+2`,
        priority: 90
      },
      {
        id: 'nav.deletion',
        label: 'Go to Deletion',
        description: 'Navigate to the deletion page',
        category: 'navigation',
        action: () => navigate('/deletion'),
        keywords: ['delete', 'remove', 'clean'],
        shortcut: `${commandSymbol}+3`,
        priority: 90
      },
      {
        id: 'nav.persistence',
        label: 'Go to Persistence',
        description: 'Navigate to the persistence page',
        category: 'navigation',
        action: () => navigate('/persistence'),
        keywords: ['backup', 'history', 'save'],
        shortcut: `${commandSymbol}+4`,
        priority: 90
      },
      {
        id: 'nav.settings',
        label: 'Go to Settings',
        description: 'Navigate to the settings page',
        category: 'navigation',
        action: () => navigate('/settings'),
        keywords: ['preferences', 'config', 'options'],
        shortcut: `${commandSymbol}+5`,
        priority: 90
      },

      // Action commands
      {
        id: 'action.new-scan',
        label: 'Start New Scan',
        description: 'Begin a new folder scan',
        category: 'action',
        action: () => {
          navigate('/scanner');
          // Trigger scan start after navigation
          setTimeout(() => {
            const startButton = document.querySelector('[data-action="start-scan"]') as HTMLButtonElement;
            if (startButton) {
              startButton.click();
            }
          }, 100);
        },
        keywords: ['scan', 'new', 'start', 'begin'],
        shortcut: `${commandSymbol}+N`,
        priority: 85
      },
      {
        id: 'action.quick-scan',
        label: 'Quick Scan Current Directory',
        description: 'Scan the current working directory',
        category: 'action',
        action: () => {
          navigate('/scanner');
          setTimeout(() => {
            const quickScanButton = document.querySelector('[data-action="quick-scan"]') as HTMLButtonElement;
            if (quickScanButton) {
              quickScanButton.click();
            }
          }, 100);
        },
        keywords: ['quick', 'fast', 'current'],
        priority: 85
      },
      {
        id: 'action.toggle-theme',
        label: theme === 'dark' ? 'Switch to Light Theme' : 'Switch to Dark Theme',
        description: 'Toggle between light and dark themes',
        category: 'settings',
        action: toggleTheme,
        keywords: ['theme', 'dark', 'light', 'appearance'],
        shortcut: `${commandSymbol}+Shift+T`,
        priority: 80
      },
      {
        id: 'action.toggle-sidebar',
        label: 'Toggle Sidebar',
        description: 'Show or hide the navigation sidebar',
        category: 'action',
        action: () => {
          const toggleButton = document.querySelector('.sidebar-toggle') as HTMLButtonElement;
          if (toggleButton) {
            toggleButton.click();
          }
        },
        keywords: ['sidebar', 'navigation', 'menu'],
        shortcut: `${commandSymbol}+B`,
        priority: 80
      },
      {
        id: 'action.refresh',
        label: 'Refresh Current View',
        description: 'Reload the current page data',
        category: 'action',
        action: () => window.location.reload(),
        keywords: ['reload', 'refresh', 'update'],
        shortcut: `${commandSymbol}+R`,
        priority: 75
      },

      // Search commands
      {
        id: 'search.focus',
        label: 'Focus Search',
        description: 'Focus the search input field',
        category: 'search',
        action: () => {
          const searchInput = document.querySelector('input[type="search"], input[placeholder*="search" i], input[placeholder*="filter" i]') as HTMLInputElement;
          if (searchInput) {
            searchInput.focus();
            searchInput.select();
          }
        },
        keywords: ['find', 'filter', 'search'],
        shortcut: `${commandSymbol}+F`,
        priority: 80
      },
      {
        id: 'search.clear',
        label: 'Clear Search',
        description: 'Clear the current search query',
        category: 'search',
        action: () => {
          const searchInput = document.querySelector('input[type="search"], input[placeholder*="search" i], input[placeholder*="filter" i]') as HTMLInputElement;
          if (searchInput) {
            searchInput.value = '';
            searchInput.dispatchEvent(new Event('input', { bubbles: true }));
          }
        },
        keywords: ['clear', 'reset'],
        priority: 75
      },

      // Help commands
      {
        id: 'help.shortcuts',
        label: 'Show Keyboard Shortcuts',
        description: 'Display all available keyboard shortcuts',
        category: 'help',
        action: openShortcutsHelp,
        keywords: ['keyboard', 'shortcuts', 'hotkeys', 'keys'],
        shortcut: `${commandSymbol}+/`,
        priority: 70
      },
      {
        id: 'help.about',
        label: 'About NodeVac',
        description: 'View application information',
        category: 'help',
        action: () => {
          navigate('/settings');
          setTimeout(() => {
            const aboutSection = document.querySelector('[data-section="about"]');
            if (aboutSection) {
              aboutSection.scrollIntoView({ behavior: 'smooth' });
            }
          }, 100);
        },
        keywords: ['about', 'version', 'info'],
        priority: 70
      },
      {
        id: 'help.docs',
        label: 'Open Documentation',
        description: 'View the user documentation',
        category: 'help',
        action: () => {
          window.open('https://github.com/yourusername/nodevac/wiki', '_blank');
        },
        keywords: ['docs', 'documentation', 'guide', 'manual'],
        priority: 70
      }
    ];

    // Register all built-in commands
    builtInCommands.forEach(registerCommand);

    // Cleanup on unmount
    return () => {
      builtInCommands.forEach(cmd => unregisterCommand(cmd.id));
    };
  }, [registerCommand, unregisterCommand, navigate, theme, toggleTheme, commandSymbol, openShortcutsHelp]);

  // Add context-specific commands based on current location
  useEffect(() => {
    const contextCommands: Command[] = [];

    if (location.pathname === '/scanner') {
      contextCommands.push(
        {
          id: 'scanner.start',
          label: 'Start Scan',
          description: 'Begin scanning for node_modules',
          category: 'action',
          action: () => {
            const startButton = document.querySelector('[data-action="start-scan"]') as HTMLButtonElement;
            if (startButton) {
              startButton.click();
            }
          },
          keywords: ['run', 'begin', 'execute'],
          shortcut: 'Enter',
          priority: 95
        },
        {
          id: 'scanner.stop',
          label: 'Stop Scan',
          description: 'Cancel the current scan',
          category: 'action',
          action: () => {
            const stopButton = document.querySelector('[data-action="stop-scan"]') as HTMLButtonElement;
            if (stopButton) {
              stopButton.click();
            }
          },
          keywords: ['cancel', 'abort', 'stop'],
          shortcut: 'Escape',
          priority: 95
        },
        {
          id: 'scanner.export',
          label: 'Export Results',
          description: 'Export scan results to file',
          category: 'action',
          action: () => {
            const exportButton = document.querySelector('[data-action="export-results"]') as HTMLButtonElement;
            if (exportButton) {
              exportButton.click();
            }
          },
          keywords: ['save', 'download', 'export'],
          shortcut: `${commandSymbol}+Shift+S`,
          priority: 85
        }
      );
    }

    if (location.pathname === '/deletion') {
      contextCommands.push(
        {
          id: 'deletion.select-all',
          label: 'Select All Items',
          description: 'Select all items for deletion',
          category: 'action',
          action: () => {
            const selectAllButton = document.querySelector('[data-action="select-all"]') as HTMLButtonElement;
            if (selectAllButton) {
              selectAllButton.click();
            }
          },
          keywords: ['all', 'select'],
          shortcut: `${commandSymbol}+A`,
          priority: 85
        },
        {
          id: 'deletion.delete-selected',
          label: 'Delete Selected Items',
          description: 'Delete the selected items',
          category: 'action',
          action: () => {
            const deleteButton = document.querySelector('[data-action="delete-selected"]') as HTMLButtonElement;
            if (deleteButton) {
              deleteButton.click();
            }
          },
          keywords: ['remove', 'delete', 'trash'],
          shortcut: 'Delete',
          priority: 85
        }
      );
    }

    // Register context commands
    contextCommands.forEach(registerCommand);

    // Cleanup
    return () => {
      contextCommands.forEach(cmd => unregisterCommand(cmd.id));
    };
  }, [location.pathname, registerCommand, unregisterCommand, commandSymbol]);

  const value: CommandPaletteContextType = {
    isOpen,
    openPalette,
    closePalette,
    togglePalette,
    commands,
    registerCommand,
    unregisterCommand,
    executeCommand,
    recentCommands,
    addToRecent,
    searchCommands
  };

  return (
    <CommandPaletteContext.Provider value={value}>
      {children}
    </CommandPaletteContext.Provider>
  );
};