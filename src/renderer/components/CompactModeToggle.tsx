import React, { useState } from 'react';
import { useCompactMode } from '../contexts/CompactModeContext';
import { useKeyboardShortcuts } from '../contexts/KeyboardShortcutsContext';
import { useCommandPalette } from '../contexts/CommandPaletteContext';
import {
  Squares2X2Icon,
  ViewColumnsIcon,
  RectangleGroupIcon,
  ChevronDownIcon,
  CheckIcon,
  Cog6ToothIcon
} from '@heroicons/react/24/outline';
import Tooltip from './Tooltip';

interface CompactModeToggleProps {
  showLabel?: boolean;
  className?: string;
}

const CompactModeToggle: React.FC<CompactModeToggleProps> = ({ 
  showLabel = true,
  className = '' 
}) => {
  const { 
    density, 
    settings, 
    setDensity, 
    updateSettings,
    toggleCompactMode 
  } = useCompactMode();
  const { registerShortcut, unregisterShortcut } = useKeyboardShortcuts();
  const { registerCommand, unregisterCommand } = useCommandPalette();
  const [showMenu, setShowMenu] = useState(false);
  const [showSettings, setShowSettings] = useState(false);

  // Register keyboard shortcut
  React.useEffect(() => {
    const shortcut = {
      id: 'compact-mode.toggle',
      key: 'd',
      ctrlKey: true,
      altKey: true,
      action: toggleCompactMode,
      description: 'Toggle compact mode',
      category: 'View',
      priority: 80
    };

    registerShortcut(shortcut);
    return () => unregisterShortcut('compact-mode.toggle');
  }, [toggleCompactMode, registerShortcut, unregisterShortcut]);

  // Register command palette command
  React.useEffect(() => {
    
    const commands = [
      {
        id: 'density.comfortable',
        label: 'Set Comfortable Density',
        description: 'Default spacing and font sizes',
        icon: ViewColumnsIcon,
        category: 'settings' as const,
        action: () => setDensity('comfortable'),
        keywords: ['density', 'spacing', 'normal', 'default'],
        enabled: density !== 'comfortable'
      },
      {
        id: 'density.compact',
        label: 'Set Compact Density',
        description: 'Reduced spacing for more content',
        icon: Squares2X2Icon,
        category: 'settings' as const,
        action: () => setDensity('compact'),
        keywords: ['density', 'compact', 'dense', 'tight'],
        enabled: density !== 'compact'
      },
      {
        id: 'density.spacious',
        label: 'Set Spacious Density',
        description: 'Extra spacing for better readability',
        icon: RectangleGroupIcon,
        category: 'settings' as const,
        action: () => setDensity('spacious'),
        keywords: ['density', 'spacious', 'loose', 'relaxed'],
        enabled: density !== 'spacious'
      }
    ];

    commands.forEach(registerCommand);
    return () => {
      commands.forEach(cmd => unregisterCommand(cmd.id));
    };
  }, [density, setDensity, registerCommand, unregisterCommand]);

  const getDensityIcon = () => {
    switch (density) {
      case 'compact':
        return Squares2X2Icon;
      case 'spacious':
        return RectangleGroupIcon;
      default:
        return ViewColumnsIcon;
    }
  };

  const getDensityLabel = () => {
    switch (density) {
      case 'compact':
        return 'Compact';
      case 'spacious':
        return 'Spacious';
      default:
        return 'Comfortable';
    }
  };

  const Icon = getDensityIcon();

  return (
    <div className={`relative ${className}`}>
      <Tooltip
        content={`Display density: ${getDensityLabel()} (Ctrl+Alt+D)`}
        position="bottom"
      >
        <button
          onClick={() => setShowMenu(!showMenu)}
          className={`
            inline-flex items-center px-3 py-2 rounded-lg
            text-gray-700 dark:text-gray-300
            hover:bg-gray-100 dark:hover:bg-gray-700
            transition-colors duration-200
            ${showMenu ? 'bg-gray-100 dark:bg-gray-700' : ''}
          `}
          aria-label="Display density settings"
          aria-expanded={showMenu}
        >
          <Icon className="w-5 h-5" />
          {showLabel && (
            <>
              <span className="ml-2 text-sm font-medium">
                {getDensityLabel()}
              </span>
              <ChevronDownIcon className={`
                ml-1 w-4 h-4 transition-transform duration-200
                ${showMenu ? 'rotate-180' : ''}
              `} />
            </>
          )}
        </button>
      </Tooltip>

      {/* Dropdown Menu */}
      {showMenu && (
        <>
          <div 
            className="fixed inset-0 z-40" 
            onClick={() => setShowMenu(false)}
          />
          <div className="
            absolute right-0 mt-2 w-64 z-50
            bg-white dark:bg-gray-800
            rounded-lg shadow-lg
            border border-gray-200 dark:border-gray-700
            overflow-hidden
          ">
            {/* Density Options */}
            <div className="p-2">
              <div className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider px-2 py-1">
                Display Density
              </div>
              
              <button
                onClick={() => {
                  setDensity('comfortable');
                  setShowMenu(false);
                }}
                className={`
                  w-full flex items-center justify-between px-3 py-2 rounded
                  text-sm text-left
                  ${density === 'comfortable' 
                    ? 'bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300' 
                    : 'hover:bg-gray-50 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300'
                  }
                `}
              >
                <div className="flex items-center">
                  <ViewColumnsIcon className="w-4 h-4 mr-2" />
                  <div>
                    <div className="font-medium">Comfortable</div>
                    <div className="text-xs opacity-75">Default spacing</div>
                  </div>
                </div>
                {density === 'comfortable' && <CheckIcon className="w-4 h-4" />}
              </button>

              <button
                onClick={() => {
                  setDensity('compact');
                  setShowMenu(false);
                }}
                className={`
                  w-full flex items-center justify-between px-3 py-2 rounded
                  text-sm text-left
                  ${density === 'compact' 
                    ? 'bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300' 
                    : 'hover:bg-gray-50 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300'
                  }
                `}
              >
                <div className="flex items-center">
                  <Squares2X2Icon className="w-4 h-4 mr-2" />
                  <div>
                    <div className="font-medium">Compact</div>
                    <div className="text-xs opacity-75">More content visible</div>
                  </div>
                </div>
                {density === 'compact' && <CheckIcon className="w-4 h-4" />}
              </button>

              <button
                onClick={() => {
                  setDensity('spacious');
                  setShowMenu(false);
                }}
                className={`
                  w-full flex items-center justify-between px-3 py-2 rounded
                  text-sm text-left
                  ${density === 'spacious' 
                    ? 'bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300' 
                    : 'hover:bg-gray-50 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300'
                  }
                `}
              >
                <div className="flex items-center">
                  <RectangleGroupIcon className="w-4 h-4 mr-2" />
                  <div>
                    <div className="font-medium">Spacious</div>
                    <div className="text-xs opacity-75">Extra breathing room</div>
                  </div>
                </div>
                {density === 'spacious' && <CheckIcon className="w-4 h-4" />}
              </button>
            </div>

            {/* Advanced Settings */}
            <div className="border-t border-gray-200 dark:border-gray-700 p-2">
              <button
                onClick={() => {
                  setShowSettings(!showSettings);
                }}
                className="
                  w-full flex items-center justify-between px-3 py-2 rounded
                  text-sm text-left
                  hover:bg-gray-50 dark:hover:bg-gray-700
                  text-gray-700 dark:text-gray-300
                "
              >
                <div className="flex items-center">
                  <Cog6ToothIcon className="w-4 h-4 mr-2" />
                  <span className="font-medium">Advanced Settings</span>
                </div>
                <ChevronDownIcon className={`
                  w-4 h-4 transition-transform duration-200
                  ${showSettings ? 'rotate-180' : ''}
                `} />
              </button>

              {showSettings && (
                <div className="mt-2 space-y-2 px-2">
                  <label className="flex items-center text-sm">
                    <input
                      type="checkbox"
                      checked={settings.reducedAnimations}
                      onChange={(e) => updateSettings({ reducedAnimations: e.target.checked })}
                      className="mr-2 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                    />
                    <span className="text-gray-700 dark:text-gray-300">Reduce animations</span>
                  </label>
                  
                  <label className="flex items-center text-sm">
                    <input
                      type="checkbox"
                      checked={settings.condensedHeaders}
                      onChange={(e) => updateSettings({ condensedHeaders: e.target.checked })}
                      className="mr-2 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                    />
                    <span className="text-gray-700 dark:text-gray-300">Condensed headers</span>
                  </label>
                  
                  <label className="flex items-center text-sm">
                    <input
                      type="checkbox"
                      checked={settings.minimalBorders}
                      onChange={(e) => updateSettings({ minimalBorders: e.target.checked })}
                      className="mr-2 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                    />
                    <span className="text-gray-700 dark:text-gray-300">Minimal borders</span>
                  </label>
                  
                  <label className="flex items-center text-sm">
                    <input
                      type="checkbox"
                      checked={settings.compactFonts}
                      onChange={(e) => updateSettings({ compactFonts: e.target.checked })}
                      className="mr-2 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                    />
                    <span className="text-gray-700 dark:text-gray-300">Compact fonts</span>
                  </label>
                  
                  <label className="flex items-center text-sm">
                    <input
                      type="checkbox"
                      checked={settings.hideDescriptions}
                      onChange={(e) => updateSettings({ hideDescriptions: e.target.checked })}
                      className="mr-2 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                    />
                    <span className="text-gray-700 dark:text-gray-300">Hide descriptions</span>
                  </label>
                </div>
              )}
            </div>

            {/* Keyboard Shortcut */}
            <div className="
              border-t border-gray-200 dark:border-gray-700
              px-4 py-2 bg-gray-50 dark:bg-gray-900/50
            ">
              <div className="text-xs text-gray-500 dark:text-gray-400">
                Keyboard shortcut: <kbd className="px-1 py-0.5 bg-gray-200 dark:bg-gray-700 rounded text-xs">Ctrl+Alt+D</kbd>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default CompactModeToggle;