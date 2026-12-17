import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useCommandPalette, Command } from '../contexts/CommandPaletteContext';
import {
  MagnifyingGlassIcon,
  HomeIcon,
  Cog6ToothIcon,
  BoltIcon,
  ClockIcon,
  QuestionMarkCircleIcon,
  ArrowRightIcon,
  FolderIcon,
  CommandLineIcon
} from '@heroicons/react/24/outline';

const CommandPalette: React.FC = () => {
  const {
    isOpen,
    closePalette,
    commands,
    executeCommand,
    recentCommands,
    searchCommands
  } = useCommandPalette();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [isExecuting, setIsExecuting] = useState(false);
  
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const itemRefs = useRef<(HTMLButtonElement | null)[]>([]);

  // Detect OS for display
  const isMac = navigator.platform.toUpperCase().indexOf('MAC') >= 0;

  // Get filtered commands based on search
  const filteredCommands = useMemo(() => {
    if (!searchQuery) {
      // Show recent commands when no search query
      const recentIds = new Set(recentCommands.map(c => c.id));
      const otherCommands = commands.filter(c => !recentIds.has(c.id) && !c.hidden && c.enabled !== false);
      
      return {
        recent: recentCommands,
        suggestions: otherCommands.slice(0, 5),
        all: []
      };
    }

    const results = searchCommands(searchQuery);
    
    // Group by category
    const grouped: Record<string, Command[]> = {};
    results.forEach(command => {
      if (!grouped[command.category]) {
        grouped[command.category] = [];
      }
      grouped[command.category].push(command);
    });

    return {
      recent: [],
      suggestions: [],
      all: results,
      grouped
    };
  }, [searchQuery, commands, recentCommands, searchCommands]);

  // Calculate total number of visible items
  const totalItems = useMemo(() => {
    if (!searchQuery) {
      return filteredCommands.recent.length + filteredCommands.suggestions.length;
    }
    return filteredCommands.all.length;
  }, [filteredCommands, searchQuery]);

  // Reset state when opening/closing
  useEffect(() => {
    if (isOpen) {
      setSearchQuery('');
      setSelectedIndex(0);
      setIsExecuting(false);
      // Focus input after a short delay to ensure it's rendered
      setTimeout(() => {
        inputRef.current?.focus();
      }, 50);
    }
  }, [isOpen]);

  // Handle keyboard navigation
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (!isOpen) return;

      switch (event.key) {
        case 'ArrowDown':
          event.preventDefault();
          setSelectedIndex(prev => (prev + 1) % totalItems);
          break;
        case 'ArrowUp':
          event.preventDefault();
          setSelectedIndex(prev => (prev - 1 + totalItems) % totalItems);
          break;
        case 'Enter':
          event.preventDefault();
          handleExecute(selectedIndex);
          break;
        case 'Escape':
          event.preventDefault();
          closePalette();
          break;
        case 'Home':
          event.preventDefault();
          setSelectedIndex(0);
          break;
        case 'End':
          event.preventDefault();
          setSelectedIndex(totalItems - 1);
          break;
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, selectedIndex, totalItems, closePalette]);

  // Scroll selected item into view
  useEffect(() => {
    const selectedItem = itemRefs.current[selectedIndex];
    if (selectedItem && listRef.current) {
      const listRect = listRef.current.getBoundingClientRect();
      const itemRect = selectedItem.getBoundingClientRect();
      
      if (itemRect.bottom > listRect.bottom) {
        selectedItem.scrollIntoView({ block: 'end', behavior: 'smooth' });
      } else if (itemRect.top < listRect.top) {
        selectedItem.scrollIntoView({ block: 'start', behavior: 'smooth' });
      }
    }
  }, [selectedIndex]);

  const handleExecute = async (index: number) => {
    if (isExecuting) return;

    let command: Command | undefined;
    
    if (!searchQuery) {
      // Handle recent and suggestions
      if (index < filteredCommands.recent.length) {
        command = filteredCommands.recent[index];
      } else {
        const suggestionIndex = index - filteredCommands.recent.length;
        command = filteredCommands.suggestions[suggestionIndex];
      }
    } else {
      command = filteredCommands.all[index];
    }

    if (command) {
      setIsExecuting(true);
      try {
        await executeCommand(command.id);
      } finally {
        setIsExecuting(false);
      }
    }
  };

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case 'navigation':
        return FolderIcon;
      case 'action':
        return BoltIcon;
      case 'search':
        return MagnifyingGlassIcon;
      case 'recent':
        return ClockIcon;
      case 'settings':
        return Cog6ToothIcon;
      case 'help':
        return QuestionMarkCircleIcon;
      default:
        return CommandLineIcon;
    }
  };

  const formatShortcut = (shortcut: string) => {
    if (!shortcut) return null;
    
    // Replace common symbols with readable versions
    return shortcut
      .replace('Ctrl', isMac ? '⌘' : 'Ctrl')
      .replace('Alt', isMac ? '⌥' : 'Alt')
      .replace('Shift', isMac ? '⇧' : 'Shift')
      .replace('Enter', '⏎')
      .replace('Escape', 'Esc');
  };

  const renderCommand = (command: Command, index: number, isSelected: boolean) => {
    const Icon = command.icon || getCategoryIcon(command.category);
    
    return (
      <button
        key={command.id}
        ref={el => itemRefs.current[index] = el}
        className={`
          w-full px-4 py-3 flex items-center justify-between
          transition-colors duration-150 text-left
          ${isSelected 
            ? 'bg-blue-50 dark:bg-blue-900/30 text-blue-900 dark:text-blue-100' 
            : 'hover:bg-gray-50 dark:hover:bg-gray-700/50 text-gray-900 dark:text-gray-100'
          }
          ${command.enabled === false ? 'opacity-50' : ''}
        `}
        onClick={() => handleExecute(index)}
        onMouseEnter={() => setSelectedIndex(index)}
        disabled={command.enabled === false || isExecuting}
      >
        <div className="flex items-center space-x-3 flex-1 min-w-0">
          <div className={`
            flex-shrink-0 w-10 h-10 rounded-lg flex items-center justify-center
            ${isSelected 
              ? 'bg-blue-100 dark:bg-blue-800/50' 
              : 'bg-gray-100 dark:bg-gray-700'
            }
          `}>
            <Icon className="w-5 h-5" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="font-medium truncate">{command.label}</div>
            {command.description && (
              <div className="text-sm text-gray-500 dark:text-gray-400 truncate">
                {command.description}
              </div>
            )}
          </div>
        </div>
        {command.shortcut && (
          <kbd className="
            hidden sm:inline-flex items-center px-2 py-1 
            text-xs font-medium rounded
            bg-gray-100 dark:bg-gray-700 
            text-gray-600 dark:text-gray-300
            border border-gray-200 dark:border-gray-600
          ">
            {formatShortcut(command.shortcut)}
          </kbd>
        )}
        {isSelected && (
          <ArrowRightIcon className="w-4 h-4 text-blue-500 dark:text-blue-400 ml-2 sm:hidden" />
        )}
      </button>
    );
  };

  if (!isOpen) return null;

  let currentIndex = 0;

  return (
    <div 
      className="fixed inset-0 z-[100] overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="command-palette-title"
    >
      {/* Backdrop */}
      <div 
        className="fixed inset-0 bg-black/50 backdrop-blur-sm transition-opacity"
        onClick={closePalette}
      />

      {/* Command Palette */}
      <div className="relative min-h-screen flex items-start justify-center pt-[10vh] px-4">
        <div className="
          relative w-full max-w-2xl
          bg-white dark:bg-gray-800 
          rounded-xl shadow-2xl
          overflow-hidden
          transform transition-all
        ">
          {/* Search Input */}
          <div className="relative border-b border-gray-200 dark:border-gray-700">
            <MagnifyingGlassIcon className="
              absolute left-4 top-1/2 transform -translate-y-1/2
              w-5 h-5 text-gray-400 dark:text-gray-500
            " />
            <input
              ref={inputRef}
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Type a command or search..."
              className="
                w-full pl-12 pr-4 py-4
                bg-transparent
                text-gray-900 dark:text-gray-100
                placeholder-gray-500 dark:placeholder-gray-400
                focus:outline-none
                text-lg
              "
              aria-label="Command search"
            />
            <div className="absolute right-4 top-1/2 transform -translate-y-1/2 flex items-center space-x-2">
              <kbd className="px-2 py-1 text-xs font-medium rounded bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 border border-gray-200 dark:border-gray-600">
                ↑↓
              </kbd>
              <span className="text-xs text-gray-500 dark:text-gray-400">Navigate</span>
              <kbd className="px-2 py-1 text-xs font-medium rounded bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 border border-gray-200 dark:border-gray-600">
                ⏎
              </kbd>
              <span className="text-xs text-gray-500 dark:text-gray-400">Select</span>
              <kbd className="px-2 py-1 text-xs font-medium rounded bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 border border-gray-200 dark:border-gray-600">
                Esc
              </kbd>
              <span className="text-xs text-gray-500 dark:text-gray-400">Close</span>
            </div>
          </div>

          {/* Results */}
          <div 
            ref={listRef}
            className="max-h-[60vh] overflow-y-auto"
            role="listbox"
            aria-label="Command results"
          >
            {totalItems === 0 ? (
              <div className="p-8 text-center">
                <div className="text-gray-400 dark:text-gray-500 mb-2">
                  <CommandLineIcon className="w-12 h-12 mx-auto mb-3" />
                </div>
                <p className="text-gray-500 dark:text-gray-400">
                  No commands found for "{searchQuery}"
                </p>
                <p className="text-sm text-gray-400 dark:text-gray-500 mt-2">
                  Try searching for something else
                </p>
              </div>
            ) : (
              <>
                {/* Recent Commands */}
                {!searchQuery && filteredCommands.recent.length > 0 && (
                  <div>
                    <div className="px-4 py-2 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider bg-gray-50 dark:bg-gray-900/50">
                      Recent
                    </div>
                    {filteredCommands.recent.map((command, idx) => {
                      const isSelected = currentIndex === selectedIndex;
                      const element = renderCommand(command, currentIndex, isSelected);
                      currentIndex++;
                      return element;
                    })}
                  </div>
                )}

                {/* Suggestions */}
                {!searchQuery && filteredCommands.suggestions.length > 0 && (
                  <div>
                    <div className="px-4 py-2 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider bg-gray-50 dark:bg-gray-900/50">
                      Suggestions
                    </div>
                    {filteredCommands.suggestions.map((command, idx) => {
                      const isSelected = currentIndex === selectedIndex;
                      const element = renderCommand(command, currentIndex, isSelected);
                      currentIndex++;
                      return element;
                    })}
                  </div>
                )}

                {/* Search Results */}
                {searchQuery && filteredCommands.grouped && (
                  Object.entries(filteredCommands.grouped).map(([category, categoryCommands]) => (
                    <div key={category}>
                      <div className="px-4 py-2 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider bg-gray-50 dark:bg-gray-900/50">
                        {category}
                      </div>
                      {categoryCommands.map((command, idx) => {
                        const isSelected = currentIndex === selectedIndex;
                        const element = renderCommand(command, currentIndex, isSelected);
                        currentIndex++;
                        return element;
                      })}
                    </div>
                  ))
                )}

                {/* All results (ungrouped) */}
                {searchQuery && !filteredCommands.grouped && filteredCommands.all.map((command, idx) => {
                  const isSelected = currentIndex === selectedIndex;
                  const element = renderCommand(command, currentIndex, isSelected);
                  currentIndex++;
                  return element;
                })}
              </>
            )}
          </div>

          {/* Footer */}
          {totalItems > 0 && (
            <div className="
              px-4 py-3 
              border-t border-gray-200 dark:border-gray-700
              bg-gray-50 dark:bg-gray-900/50
              text-xs text-gray-500 dark:text-gray-400
              flex items-center justify-between
            ">
              <div>
                {totalItems} command{totalItems !== 1 ? 's' : ''} available
              </div>
              <div className="flex items-center space-x-3">
                <span>Type to filter</span>
                <span>•</span>
                <span>{isMac ? '⌘K' : 'Ctrl+K'} to toggle</span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default CommandPalette;