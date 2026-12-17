import React, { useEffect } from 'react';
import { useCommandPalette } from '../contexts/CommandPaletteContext';
import { useToast } from '../components/Toast/index';
import {
  SparklesIcon,
  BeakerIcon,
  RocketLaunchIcon,
  CpuChipIcon,
  HeartIcon
} from '@heroicons/react/24/outline';

const CommandPaletteDemo: React.FC = () => {
  const { registerCommand, unregisterCommand, openPalette } = useCommandPalette();
  const { addToast } = useToast();

  useEffect(() => {
    // Register demo commands
    const demoCommands = [
      {
        id: 'demo.sparkles',
        label: 'Add Sparkles',
        description: 'Make everything sparkle with joy',
        icon: SparklesIcon,
        category: 'action' as const,
        action: () => {
          addToast({
            type: 'success',
            title: 'Sparkles Added!',
            message: 'Everything is now sparkling ✨'
          });
        },
        keywords: ['sparkle', 'magic', 'fun'],
        priority: 50
      },
      {
        id: 'demo.experiment',
        label: 'Run Experiment',
        description: 'Conduct a scientific experiment',
        icon: BeakerIcon,
        category: 'action' as const,
        action: () => {
          addToast({
            type: 'info',
            title: 'Experiment Running',
            message: 'The beakers are bubbling... 🧪'
          });
        },
        keywords: ['test', 'science', 'lab'],
        priority: 50
      },
      {
        id: 'demo.launch',
        label: 'Launch Rocket',
        description: 'To the moon and beyond!',
        icon: RocketLaunchIcon,
        category: 'action' as const,
        action: () => {
          addToast({
            type: 'warning',
            title: 'Rocket Launching!',
            message: '3... 2... 1... Liftoff! 🚀'
          });
        },
        keywords: ['space', 'moon', 'launch'],
        priority: 50
      },
      {
        id: 'demo.cpu',
        label: 'Optimize Performance',
        description: 'Make everything faster',
        icon: CpuChipIcon,
        category: 'settings' as const,
        action: () => {
          addToast({
            type: 'success',
            title: 'Performance Optimized',
            message: 'CPU running at maximum efficiency!'
          });
        },
        keywords: ['speed', 'fast', 'optimize'],
        priority: 50
      },
      {
        id: 'demo.love',
        label: 'Spread Love',
        description: 'Share the love with everyone',
        icon: HeartIcon,
        category: 'action' as const,
        action: () => {
          addToast({
            type: 'success',
            title: 'Love Spread!',
            message: 'The world is now a happier place ❤️'
          });
        },
        keywords: ['heart', 'care', 'happy'],
        priority: 50
      }
    ];

    // Register all demo commands
    demoCommands.forEach(registerCommand);

    // Cleanup
    return () => {
      demoCommands.forEach(cmd => unregisterCommand(cmd.id));
    };
  }, [registerCommand, unregisterCommand, addToast]);

  const isMac = navigator.platform.toUpperCase().indexOf('MAC') >= 0;
  const shortcut = isMac ? '⌘K' : 'Ctrl+K';

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-8">
        <div className="flex items-center mb-6">
          <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-purple-600 rounded-lg flex items-center justify-center mr-4">
            <SparklesIcon className="w-6 h-6 text-white" />
          </div>
          <div>
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
              Command Palette Demo
            </h2>
            <p className="text-gray-600 dark:text-gray-400">
              Quick access to all application commands
            </p>
          </div>
        </div>

        <div className="space-y-6">
          {/* Introduction */}
          <div className="prose prose-gray dark:prose-invert max-w-none">
            <p>
              The Command Palette provides instant access to all available commands and actions 
              in NodeVac. It's designed for power users who prefer keyboard navigation and 
              want to quickly execute commands without navigating through menus.
            </p>
          </div>

          {/* Open Button */}
          <div className="bg-gray-50 dark:bg-gray-900 rounded-lg p-6">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
              Try it out!
            </h3>
            <button
              onClick={openPalette}
              className="
                inline-flex items-center px-6 py-3
                bg-blue-600 hover:bg-blue-700
                text-white font-medium rounded-lg
                shadow-md hover:shadow-lg
                transition-all duration-200
                focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2
              "
            >
              <SparklesIcon className="w-5 h-5 mr-2" />
              Open Command Palette
              <kbd className="ml-3 px-2 py-1 text-xs bg-blue-700 rounded">
                {shortcut}
              </kbd>
            </button>
          </div>

          {/* Features */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-blue-50 dark:bg-blue-900/20 rounded-lg p-4">
              <h4 className="font-semibold text-blue-900 dark:text-blue-100 mb-2">
                Smart Search
              </h4>
              <p className="text-sm text-blue-700 dark:text-blue-300">
                Fuzzy search across command names, descriptions, and keywords
              </p>
            </div>
            <div className="bg-green-50 dark:bg-green-900/20 rounded-lg p-4">
              <h4 className="font-semibold text-green-900 dark:text-green-100 mb-2">
                Recent Commands
              </h4>
              <p className="text-sm text-green-700 dark:text-green-300">
                Quickly access your most frequently used commands
              </p>
            </div>
            <div className="bg-purple-50 dark:bg-purple-900/20 rounded-lg p-4">
              <h4 className="font-semibold text-purple-900 dark:text-purple-100 mb-2">
                Keyboard Navigation
              </h4>
              <p className="text-sm text-purple-700 dark:text-purple-300">
                Navigate with arrow keys, select with Enter, close with Escape
              </p>
            </div>
            <div className="bg-orange-50 dark:bg-orange-900/20 rounded-lg p-4">
              <h4 className="font-semibold text-orange-900 dark:text-orange-100 mb-2">
                Context Aware
              </h4>
              <p className="text-sm text-orange-700 dark:text-orange-300">
                Shows relevant commands based on your current page
              </p>
            </div>
          </div>

          {/* Available Commands */}
          <div className="border-t border-gray-200 dark:border-gray-700 pt-6">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
              Available Commands
            </h3>
            <div className="space-y-2">
              <div className="text-sm text-gray-600 dark:text-gray-400">
                <p>• <strong>Navigation:</strong> Jump to any page (Dashboard, Scanner, Settings, etc.)</p>
                <p>• <strong>Actions:</strong> Start scan, toggle theme, open settings, etc.</p>
                <p>• <strong>Search:</strong> Focus search fields, clear filters</p>
                <p>• <strong>Help:</strong> View keyboard shortcuts, documentation</p>
                <p>• <strong>Demo:</strong> Fun demo commands to try out!</p>
              </div>
            </div>
          </div>

          {/* Keyboard Shortcuts */}
          <div className="bg-gray-100 dark:bg-gray-700 rounded-lg p-4">
            <h4 className="font-semibold text-gray-900 dark:text-white mb-3">
              Keyboard Shortcuts
            </h4>
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-600 dark:text-gray-400">Open Command Palette</span>
                <kbd className="px-2 py-1 bg-white dark:bg-gray-600 rounded text-xs font-mono">
                  {shortcut}
                </kbd>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600 dark:text-gray-400">Navigate</span>
                <kbd className="px-2 py-1 bg-white dark:bg-gray-600 rounded text-xs font-mono">
                  ↑ ↓
                </kbd>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600 dark:text-gray-400">Select Command</span>
                <kbd className="px-2 py-1 bg-white dark:bg-gray-600 rounded text-xs font-mono">
                  Enter
                </kbd>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600 dark:text-gray-400">Close</span>
                <kbd className="px-2 py-1 bg-white dark:bg-gray-600 rounded text-xs font-mono">
                  Escape
                </kbd>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CommandPaletteDemo;