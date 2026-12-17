import React, { useState, useEffect, useMemo } from 'react';
import { useKeyboardShortcuts } from '../contexts/KeyboardShortcutsContext';

interface KeyboardShortcutsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const KeyboardShortcutsModal: React.FC<KeyboardShortcutsModalProps> = ({
  isOpen,
  onClose,
}) => {
  const { getShortcutsByCategory, formatShortcutKey, isEnabled, setEnabled } = useKeyboardShortcuts();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [showOnlyAvailable, setShowOnlyAvailable] = useState(false);

  // Get shortcuts grouped by category
  const shortcutGroups = useMemo(() => {
    return getShortcutsByCategory();
  }, [getShortcutsByCategory]);

  // Get all unique categories
  const categories = useMemo(() => {
    const cats = ['All', ...shortcutGroups.map(group => group.category)];
    return [...new Set(cats)];
  }, [shortcutGroups]);

  // Filter shortcuts based on search and category
  const filteredGroups = useMemo(() => {
    return shortcutGroups
      .map(group => {
        if (selectedCategory !== 'All' && group.category !== selectedCategory) {
          return null;
        }

        const filteredShortcuts = group.shortcuts.filter(shortcut => {
          const matchesSearch = searchQuery === '' || 
            shortcut.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
            formatShortcutKey(shortcut).toLowerCase().includes(searchQuery.toLowerCase());
          
          const matchesAvailability = !showOnlyAvailable || shortcut.enabled !== false;
          
          return matchesSearch && matchesAvailability;
        });

        return filteredShortcuts.length > 0 ? { ...group, shortcuts: filteredShortcuts } : null;
      })
      .filter(Boolean) as Array<{ category: string; shortcuts: Array<any> }>;
  }, [shortcutGroups, searchQuery, selectedCategory, showOnlyAvailable, formatShortcutKey]);

  // Reset search when modal opens
  useEffect(() => {
    if (isOpen) {
      setSearchQuery('');
      setSelectedCategory('All');
    }
  }, [isOpen]);

  // Handle escape key to close modal
  useEffect(() => {
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && isOpen) {
        onClose();
      }
    };

    if (isOpen) {
      document.addEventListener('keydown', handleEscape);
      return () => document.removeEventListener('keydown', handleEscape);
    }
  }, [isOpen, onClose]);

  const handlePrint = () => {
    const printContent = document.getElementById('shortcuts-content');
    if (printContent) {
      const originalContent = document.body.innerHTML;
      const printHtml = `
        <!DOCTYPE html>
        <html>
          <head>
            <title>NodeVac Keyboard Shortcuts</title>
            <style>
              body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; }
              .shortcut-group { margin-bottom: 2rem; }
              .category-title { font-size: 1.25rem; font-weight: 600; margin-bottom: 1rem; color: #1f2937; }
              .shortcut-item { display: flex; justify-content: space-between; margin-bottom: 0.5rem; padding: 0.5rem 0; border-bottom: 1px solid #f3f4f6; }
              .shortcut-description { flex: 1; }
              .shortcut-keys { font-family: monospace; background: #f9fafb; padding: 0.25rem 0.5rem; border-radius: 0.25rem; }
              @media print { .no-print { display: none; } }
            </style>
          </head>
          <body>
            <h1>NodeVac Keyboard Shortcuts</h1>
            ${printContent.innerHTML}
          </body>
        </html>
      `;
      
      const printWindow = window.open('', '_blank');
      if (printWindow) {
        printWindow.document.write(printHtml);
        printWindow.document.close();
        printWindow.print();
      }
    }
  };

  const handleExport = () => {
    const shortcuts = filteredGroups.flatMap(group => 
      group.shortcuts.map(shortcut => ({
        category: group.category,
        shortcut: formatShortcutKey(shortcut),
        description: shortcut.description,
        enabled: shortcut.enabled !== false
      }))
    );

    const csvContent = [
      'Category,Shortcut,Description,Enabled',
      ...shortcuts.map(s => `"${s.category}","${s.shortcut}","${s.description}","${s.enabled}"`)
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'nodevac-keyboard-shortcuts.csv';
    link.click();
    URL.revokeObjectURL(url);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-hidden" role="dialog" aria-modal="true" aria-labelledby="shortcuts-title">
      {/* Backdrop */}
      <div className="fixed inset-0 bg-black/50 transition-opacity" onClick={onClose} />
      
      {/* Modal */}
      <div className="fixed inset-0 flex items-center justify-center p-4">
        <div className="relative w-full max-w-4xl max-h-[90vh] bg-white dark:bg-gray-800 rounded-lg shadow-xl overflow-hidden">
          {/* Header */}
          <div className="flex items-center justify-between px-6 py-4 bg-gray-50 dark:bg-gray-700 border-b border-gray-200 dark:border-gray-600">
            <div className="flex items-center space-x-3">
              <div className="flex items-center justify-center w-10 h-10 bg-blue-100 dark:bg-blue-900 rounded-lg">
                <svg className="w-5 h-5 text-blue-600 dark:text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
              </div>
              <div>
                <h2 id="shortcuts-title" className="text-lg font-semibold text-gray-900 dark:text-white">
                  Keyboard Shortcuts
                </h2>
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  Navigate and interact with NodeVac efficiently
                </p>
              </div>
            </div>
            
            <div className="flex items-center space-x-2">
              <div className="flex items-center space-x-2">
                <label className="text-sm text-gray-700 dark:text-gray-300">
                  <input
                    type="checkbox"
                    checked={isEnabled}
                    onChange={(e) => setEnabled(e.target.checked)}
                    className="mr-2"
                  />
                  Enable shortcuts
                </label>
              </div>
              
              <button
                onClick={onClose}
                className="p-2 rounded-lg text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-600 transition-colors"
                aria-label="Close shortcuts modal"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
          </div>

          {/* Controls */}
          <div className="px-6 py-4 bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-600">
            <div className="flex flex-col sm:flex-row gap-4">
              {/* Search */}
              <div className="flex-1">
                <div className="relative">
                  <svg className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                  </svg>
                  <input
                    type="text"
                    placeholder="Search shortcuts..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full pl-10 pr-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  />
                </div>
              </div>

              {/* Category Filter */}
              <div className="sm:w-48">
                <select
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                >
                  {categories.map(category => (
                    <option key={category} value={category}>
                      {category}
                    </option>
                  ))}
                </select>
              </div>

              {/* Show Only Available */}
              <div className="flex items-center">
                <label className="flex items-center text-sm text-gray-700 dark:text-gray-300">
                  <input
                    type="checkbox"
                    checked={showOnlyAvailable}
                    onChange={(e) => setShowOnlyAvailable(e.target.checked)}
                    className="mr-2 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                  />
                  Available only
                </label>
              </div>
            </div>
          </div>

          {/* Content */}
          <div className="flex-1 overflow-y-auto px-6 py-4 max-h-96" id="shortcuts-content">
            {filteredGroups.length === 0 ? (
              <div className="text-center py-8">
                <svg className="mx-auto w-12 h-12 text-gray-400 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.172 16.172a4 4 0 015.656 0M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
                <p className="text-gray-500 dark:text-gray-400">
                  No shortcuts found matching your criteria.
                </p>
              </div>
            ) : (
              <div className="space-y-6">
                {filteredGroups.map((group) => (
                  <div key={group.category} className="shortcut-group">
                    <h3 className="category-title text-sm font-semibold text-gray-900 dark:text-white uppercase tracking-wider mb-3">
                      {group.category}
                    </h3>
                    <div className="space-y-2">
                      {group.shortcuts.map((shortcut) => (
                        <div key={shortcut.id} className="shortcut-item flex items-center justify-between py-2 px-3 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">
                          <div className="flex-1">
                            <span className="text-sm text-gray-900 dark:text-white font-medium">
                              {shortcut.description}
                            </span>
                            {shortcut.enabled === false && (
                              <span className="ml-2 text-xs text-gray-500 dark:text-gray-400">(disabled)</span>
                            )}
                          </div>
                          <div className="shortcut-keys ml-4 flex items-center">
                            <kbd className="px-3 py-1.5 text-xs font-medium text-gray-800 dark:text-gray-200 bg-gray-100 dark:bg-gray-600 border border-gray-200 dark:border-gray-500 rounded-md shadow-sm">
                              {formatShortcutKey(shortcut)}
                            </kbd>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="px-6 py-4 bg-gray-50 dark:bg-gray-700 border-t border-gray-200 dark:border-gray-600">
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
              <div className="text-xs text-gray-500 dark:text-gray-400">
                Showing {filteredGroups.reduce((total, group) => total + group.shortcuts.length, 0)} shortcuts
              </div>
              
              <div className="flex space-x-3">
                <button
                  onClick={handleExport}
                  className="px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 focus:ring-2 focus:ring-blue-500 transition-colors"
                >
                  Export CSV
                </button>
                
                <button
                  onClick={handlePrint}
                  className="px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 focus:ring-2 focus:ring-blue-500 transition-colors"
                >
                  Print
                </button>
                
                <button
                  onClick={onClose}
                  className="px-4 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg focus:ring-2 focus:ring-blue-500 transition-colors"
                >
                  Got it
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default KeyboardShortcutsModal;