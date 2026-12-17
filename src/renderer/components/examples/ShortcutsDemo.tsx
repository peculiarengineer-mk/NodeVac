import React, { useState, useEffect } from 'react';
import { useScannerShortcuts } from '../../hooks/useScannerShortcuts';
import { useEnhancedTableShortcuts } from '../../hooks/useEnhancedTableShortcuts';
import { useKeyboardShortcuts } from '../../contexts/KeyboardShortcutsContext';

interface MockScanResult {
  id: string;
  project: string;
  path: string;
  size: number;
  lastModified: Date;
  isSelected?: boolean;
}

const ShortcutsDemo: React.FC = () => {
  const { openShortcutsHelp, formatShortcutKey } = useKeyboardShortcuts();
  
  // Mock data for demonstration
  const [scanResults, setScanResults] = useState<MockScanResult[]>([
    { id: '1', project: 'react-app', path: '/Users/dev/react-app/node_modules', size: 150000000, lastModified: new Date() },
    { id: '2', project: 'vue-project', path: '/Users/dev/vue-project/node_modules', size: 85000000, lastModified: new Date() },
    { id: '3', project: 'angular-cli', path: '/Users/dev/angular-cli/node_modules', size: 200000000, lastModified: new Date() },
  ]);
  
  const [selectedItems, setSelectedItems] = useState<MockScanResult[]>([]);
  const [isScanning, setIsScanning] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [focusedIndex, setFocusedIndex] = useState(0);

  // Scanner shortcuts configuration
  const scannerConfig = {
    onStartScan: () => {
      setIsScanning(true);
      console.log('🚀 Starting scan...');
    },
    onQuickScan: () => {
      setIsScanning(true);
      console.log('⚡ Quick scan started...');
    },
    onPauseScan: () => {
      setIsPaused(true);
      console.log('⏸️ Scan paused');
    },
    onResumeScan: () => {
      setIsPaused(false);
      console.log('▶️ Scan resumed');
    },
    onCancelScan: () => {
      setIsScanning(false);
      setIsPaused(false);
      console.log('❌ Scan cancelled');
    },
    onSelectAll: () => {
      setSelectedItems([...scanResults]);
      console.log('✅ Selected all items');
    },
    onDeselectAll: () => {
      setSelectedItems([]);
      console.log('🔄 Deselected all items');
    },
    onDeleteSelected: () => {
      console.log(`🗑️ Deleting ${selectedItems.length} selected items`);
      setScanResults(prev => prev.filter(item => !selectedItems.some(selected => selected.id === item.id)));
      setSelectedItems([]);
    },
    onFocusPath: () => {
      const pathInput = document.querySelector('input[placeholder*="path"]') as HTMLInputElement;
      if (pathInput) {
        pathInput.focus();
        console.log('🎯 Focused path input');
      }
    },
    onExportResults: () => {
      console.log('📤 Exporting results...');
    },
    isScanning,
    isPaused,
    hasResults: scanResults.length > 0,
    selectedCount: selectedItems.length,
    totalCount: scanResults.length
  };

  // Table shortcuts configuration
  const tableConfig = {
    data: scanResults,
    selectedItems,
    onSelectItem: (item: MockScanResult, index: number) => {
      if (!selectedItems.some(selected => selected.id === item.id)) {
        setSelectedItems(prev => [...prev, item]);
      }
      setFocusedIndex(index);
    },
    onSelectAll: () => {
      setSelectedItems([...scanResults]);
    },
    onSelectRange: (startIndex: number, endIndex: number) => {
      const start = Math.min(startIndex, endIndex);
      const end = Math.max(startIndex, endIndex);
      const rangeItems = scanResults.slice(start, end + 1);
      setSelectedItems(rangeItems);
    },
    onDeselectAll: () => {
      setSelectedItems([]);
    },
    onToggleSelection: (item: MockScanResult) => {
      setSelectedItems(prev => {
        const isSelected = prev.some(selected => selected.id === item.id);
        if (isSelected) {
          return prev.filter(selected => selected.id !== item.id);
        } else {
          return [...prev, item];
        }
      });
    },
    focusedIndex,
    onFocusChange: setFocusedIndex,
    onExpandRow: (item: MockScanResult, index: number) => {
      console.log(`📋 Toggling details for ${item.project}`);
    },
    sortableColumns: ['project', 'path', 'size', 'lastModified'],
    onSort: (column: string, direction?: 'asc' | 'desc', multiColumn?: boolean) => {
      console.log(`📊 Sorting by ${column} ${direction} ${multiColumn ? '(multi-column)' : ''}`);
    },
    onDelete: (items: MockScanResult[]) => {
      console.log(`🗑️ Deleting ${items.length} items from table`);
      setScanResults(prev => prev.filter(item => !items.some(toDelete => toDelete.id === item.id)));
      setSelectedItems([]);
    },
    tableId: 'scanner-results',
    enableArrowNavigation: true,
    enableSelection: true,
    enableActions: true
  };

  // Register shortcuts
  useScannerShortcuts(scannerConfig);
  useEnhancedTableShortcuts(tableConfig);

  const formatSize = (bytes: number) => {
    const sizes = ['B', 'KB', 'MB', 'GB'];
    if (bytes === 0) return '0 B';
    const i = Math.floor(Math.log(bytes) / Math.log(1024));
    return `${Math.round(bytes / Math.pow(1024, i) * 100) / 100} ${sizes[i]}`;
  };

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
            Keyboard Shortcuts Demo
          </h1>
          <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
            This demo shows the comprehensive keyboard shortcuts system in action.
          </p>
        </div>
        
        <button
          onClick={openShortcutsHelp}
          className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
        >
          Show Shortcuts (Cmd/Ctrl+/)
        </button>
      </div>

      {/* Scanner Controls */}
      <div className="bg-white dark:bg-gray-800 rounded-lg p-4 border border-gray-200 dark:border-gray-700">
        <h2 className="text-lg font-semibold mb-4">Scanner Controls</h2>
        
        <div className="flex items-center space-x-4 mb-4">
          <input
            type="text"
            placeholder="Enter path to scan..."
            className="flex-1 px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
          />
          
          <button
            onClick={scannerConfig.onStartScan}
            disabled={isScanning}
            className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 transition-colors"
          >
            {isScanning ? 'Scanning...' : 'Start Scan'} (Enter)
          </button>
          
          <button
            onClick={scannerConfig.onQuickScan}
            disabled={isScanning}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 transition-colors"
          >
            Quick Scan (Cmd/Ctrl+Enter)
          </button>
        </div>

        {isScanning && (
          <div className="flex items-center space-x-2 text-sm text-gray-600 dark:text-gray-400">
            <span>Scanning in progress...</span>
            <button
              onClick={isPaused ? scannerConfig.onResumeScan : scannerConfig.onPauseScan}
              className="text-blue-600 hover:text-blue-800"
            >
              {isPaused ? '▶️ Resume (Space)' : '⏸️ Pause (Space)'}
            </button>
            <button
              onClick={scannerConfig.onCancelScan}
              className="text-red-600 hover:text-red-800"
            >
              ❌ Cancel (Esc)
            </button>
          </div>
        )}
      </div>

      {/* Results Table */}
      <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700">
        <div className="flex items-center justify-between p-4 border-b border-gray-200 dark:border-gray-700">
          <h2 className="text-lg font-semibold">
            Scan Results ({scanResults.length} found, {selectedItems.length} selected)
          </h2>
          
          <div className="flex items-center space-x-2 text-sm">
            <span className="text-gray-600 dark:text-gray-400">Quick Actions:</span>
            <button
              onClick={scannerConfig.onSelectAll}
              className="text-blue-600 hover:text-blue-800"
            >
              Select All (Cmd/Ctrl+A)
            </button>
            <button
              onClick={scannerConfig.onDeselectAll}
              className="text-blue-600 hover:text-blue-800"
            >
              Deselect (Esc)
            </button>
            {selectedItems.length > 0 && (
              <button
                onClick={scannerConfig.onDeleteSelected}
                className="text-red-600 hover:text-red-800"
              >
                Delete Selected (Del)
              </button>
            )}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 dark:bg-gray-900">
              <tr>
                <th className="text-left p-3 text-sm font-medium text-gray-900 dark:text-white">
                  <input
                    type="checkbox"
                    checked={selectedItems.length === scanResults.length && scanResults.length > 0}
                    onChange={selectedItems.length === scanResults.length ? scannerConfig.onDeselectAll : scannerConfig.onSelectAll}
                    className="rounded"
                  />
                </th>
                <th className="text-left p-3 text-sm font-medium text-gray-900 dark:text-white">
                  Project (Cmd/Ctrl+1)
                </th>
                <th className="text-left p-3 text-sm font-medium text-gray-900 dark:text-white">
                  Path (Cmd/Ctrl+2)
                </th>
                <th className="text-left p-3 text-sm font-medium text-gray-900 dark:text-white">
                  Size (Cmd/Ctrl+3)
                </th>
                <th className="text-left p-3 text-sm font-medium text-gray-900 dark:text-white">
                  Modified (Cmd/Ctrl+4)
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
              {scanResults.map((item, index) => {
                const isSelected = selectedItems.some(selected => selected.id === item.id);
                const isFocused = focusedIndex === index;
                
                return (
                  <tr
                    key={item.id}
                    className={`hover:bg-gray-50 dark:hover:bg-gray-700 ${
                      isSelected ? 'bg-blue-50 dark:bg-blue-900/20' : ''
                    } ${
                      isFocused ? 'ring-2 ring-blue-500' : ''
                    }`}
                    onClick={() => tableConfig.onSelectItem(item, index)}
                  >
                    <td className="p-3">
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => tableConfig.onToggleSelection(item)}
                        className="rounded"
                      />
                    </td>
                    <td className="p-3 text-sm text-gray-900 dark:text-white font-medium">
                      {item.project}
                    </td>
                    <td className="p-3 text-sm text-gray-600 dark:text-gray-400 font-mono">
                      {item.path}
                    </td>
                    <td className="p-3 text-sm text-gray-900 dark:text-white">
                      {formatSize(item.size)}
                    </td>
                    <td className="p-3 text-sm text-gray-600 dark:text-gray-400">
                      {item.lastModified.toLocaleDateString()}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {scanResults.length === 0 && (
          <div className="text-center py-12 text-gray-500 dark:text-gray-400">
            <p>No scan results yet. Use Enter or Cmd/Ctrl+Enter to start scanning.</p>
          </div>
        )}
      </div>

      {/* Shortcuts Quick Reference */}
      <div className="bg-gray-50 dark:bg-gray-900 rounded-lg p-4">
        <h3 className="text-md font-semibold mb-3">Available Shortcuts:</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 text-sm">
          <div>
            <h4 className="font-medium mb-2 text-blue-600 dark:text-blue-400">Global</h4>
            <ul className="space-y-1 text-gray-600 dark:text-gray-400">
              <li>Cmd/Ctrl+/ - Show shortcuts</li>
              <li>Cmd/Ctrl+B - Toggle sidebar</li>
              <li>Cmd/Ctrl+1-5 - Navigate sections</li>
              <li>Cmd/Ctrl+Shift+T - Toggle theme</li>
            </ul>
          </div>
          <div>
            <h4 className="font-medium mb-2 text-green-600 dark:text-green-400">Scanner</h4>
            <ul className="space-y-1 text-gray-600 dark:text-gray-400">
              <li>Enter - Start scan</li>
              <li>Cmd/Ctrl+Enter - Quick scan</li>
              <li>Space - Pause/resume</li>
              <li>Esc - Cancel scan</li>
            </ul>
          </div>
          <div>
            <h4 className="font-medium mb-2 text-purple-600 dark:text-purple-400">Table</h4>
            <ul className="space-y-1 text-gray-600 dark:text-gray-400">
              <li>↑/↓ - Navigate rows</li>
              <li>Space - Toggle selection</li>
              <li>Cmd/Ctrl+A - Select all</li>
              <li>Delete - Remove selected</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ShortcutsDemo;