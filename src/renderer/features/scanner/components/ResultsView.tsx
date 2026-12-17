import React from 'react';
import { ScanResult } from '../types';
import { FileTreeView } from './FileTreeView';

interface ResultsViewProps {
  results: ScanResult[];
  viewMode: 'table' | 'grid' | 'tree';
  selectedItems: Set<string>;
  onSelectionChange: (selected: Set<string>) => void;
}

export const ResultsView: React.FC<ResultsViewProps> = ({ 
  results, 
  viewMode, 
  selectedItems, 
  onSelectionChange 
}) => {
  if (viewMode === 'tree') {
    return (
      <FileTreeView 
        results={results}
        selectedItems={selectedItems}
        onSelectionChange={onSelectionChange}
      />
    );
  }

  if (viewMode === 'grid') {
    return (
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 p-4">
        {results.map(result => (
          <div
            key={result.path}
            onClick={() => {
              const newSelection = new Set(selectedItems);
              if (newSelection.has(result.path)) {
                newSelection.delete(result.path);
              } else {
                newSelection.add(result.path);
              }
              onSelectionChange(newSelection);
            }}
            className={`p-4 border rounded-lg cursor-pointer transition-all ${
              selectedItems.has(result.path)
                ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20'
                : 'border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600'
            }`}
          >
            <div className="text-sm font-medium text-gray-900 dark:text-white truncate">
              {result.name}
            </div>
            <div className="text-xs text-gray-500 dark:text-gray-400 mt-1">
              {result.isDirectory ? 'Directory' : formatFileSize(result.size || 0)}
            </div>
            {result.extension && (
              <span className="inline-block mt-2 px-2 py-1 text-xs bg-gray-100 dark:bg-gray-800 rounded">
                {result.extension}
              </span>
            )}
          </div>
        ))}
      </div>
    );
  }

  // Table view (default)
  return (
    <div className="flex-1 overflow-auto">
      <table className="w-full">
        <thead className="bg-gray-50 dark:bg-gray-900 sticky top-0">
          <tr>
            <th className="px-4 py-2 text-left">
              <input
                type="checkbox"
                checked={selectedItems.size === results.length && results.length > 0}
                onChange={(e) => {
                  if (e.target.checked) {
                    onSelectionChange(new Set(results.map(r => r.path)));
                  } else {
                    onSelectionChange(new Set());
                  }
                }}
              />
            </th>
            <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
              Name
            </th>
            <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
              Type
            </th>
            <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
              Size
            </th>
            <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
              Modified
            </th>
            <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
              Path
            </th>
          </tr>
        </thead>
        <tbody className="bg-white dark:bg-gray-800">
          {results.map((result, index) => (
            <tr
              key={result.path}
              className={`${
                index % 2 === 0 ? 'bg-white dark:bg-gray-800' : 'bg-gray-50 dark:bg-gray-900'
              } hover:bg-gray-100 dark:hover:bg-gray-700`}
            >
              <td className="px-4 py-2">
                <input
                  type="checkbox"
                  checked={selectedItems.has(result.path)}
                  onChange={(e) => {
                    const newSelection = new Set(selectedItems);
                    if (e.target.checked) {
                      newSelection.add(result.path);
                    } else {
                      newSelection.delete(result.path);
                    }
                    onSelectionChange(newSelection);
                  }}
                />
              </td>
              <td className="px-4 py-2 text-sm text-gray-900 dark:text-white">
                {result.name}
              </td>
              <td className="px-4 py-2 text-sm text-gray-500 dark:text-gray-400">
                {result.isDirectory ? 'Directory' : result.extension || 'File'}
              </td>
              <td className="px-4 py-2 text-sm text-gray-500 dark:text-gray-400">
                {result.isFile ? formatFileSize(result.size || 0) : '-'}
              </td>
              <td className="px-4 py-2 text-sm text-gray-500 dark:text-gray-400">
                {result.modified ? new Date(result.modified).toLocaleString() : '-'}
              </td>
              <td className="px-4 py-2 text-sm text-gray-500 dark:text-gray-400 truncate max-w-xs">
                {result.path}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

function formatFileSize(bytes: number): string {
  const units = ['B', 'KB', 'MB', 'GB'];
  let size = bytes;
  let unitIndex = 0;
  
  while (size >= 1024 && unitIndex < units.length - 1) {
    size /= 1024;
    unitIndex++;
  }
  
  return `${size.toFixed(1)} ${units[unitIndex]}`;
}