import React, { useState, useMemo } from 'react';
import { NodeModulesEntry, SortColumn, SortDirection } from '../types';
import ResultRow from './ResultRow';
import { formatBytes } from '../utils/format';

interface ResultsTableProps {
  entries: NodeModulesEntry[];
  selectedPaths: Set<string>;
  onToggleSelection: (path: string) => void;
  onRevealInFinder: (path: string) => void;
}

const ResultsTable: React.FC<ResultsTableProps> = ({
  entries,
  selectedPaths,
  onToggleSelection,
  onRevealInFinder
}) => {
  const [sortColumn, setSortColumn] = useState<SortColumn>('size');
  const [sortDirection, setSortDirection] = useState<SortDirection>('desc');
  const [searchTerm, setSearchTerm] = useState('');

  const handleSort = (column: SortColumn) => {
    if (sortColumn === column) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      setSortColumn(column);
      setSortDirection('desc');
    }
  };

  const filteredAndSortedEntries = useMemo(() => {
    let filtered = entries;
    
    if (searchTerm) {
      filtered = entries.filter(entry =>
        entry.projectPath.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    const sorted = [...filtered].sort((a, b) => {
      let comparison = 0;
      
      switch (sortColumn) {
        case 'size':
          comparison = a.sizeBytes - b.sizeBytes;
          break;
        case 'path':
          comparison = a.projectPath.localeCompare(b.projectPath);
          break;
        case 'lastModified':
          comparison = a.mtimeMs - b.mtimeMs;
          break;
      }
      
      return sortDirection === 'asc' ? comparison : -comparison;
    });
    
    return sorted;
  }, [entries, sortColumn, sortDirection, searchTerm]);

  const selectedSize = useMemo(() => {
    return entries
      .filter(entry => selectedPaths.has(entry.path))
      .reduce((sum, entry) => sum + entry.sizeBytes, 0);
  }, [entries, selectedPaths]);

  const SortIcon: React.FC<{ column: SortColumn }> = ({ column }) => {
    if (sortColumn !== column) {
      return (
        <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16V4m0 0L3 8m4-4l4 4m6 0v12m0 0l4-4m-4 4l-4-4" />
        </svg>
      );
    }
    
    return sortDirection === 'asc' ? (
      <svg className="w-4 h-4 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 15l7-7 7 7" />
      </svg>
    ) : (
      <svg className="w-4 h-4 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
      </svg>
    );
  };

  return (
    <div className="w-full">
      <div className="mb-4 flex justify-between items-center">
        <div className="relative">
          <input
            type="text"
            placeholder="Search projects..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <svg 
            className="absolute left-3 top-2.5 w-5 h-5 text-gray-400" 
            fill="none" 
            stroke="currentColor" 
            viewBox="0 0 24 24"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
        </div>
        
        {selectedPaths.size > 0 && (
          <div className="text-sm text-gray-600">
            {selectedPaths.size} selected • {formatBytes(selectedSize)}
          </div>
        )}
      </div>

      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left">
                <input
                  type="checkbox"
                  checked={entries.length > 0 && selectedPaths.size === entries.length}
                  onChange={() => {
                    if (selectedPaths.size === entries.length) {
                      entries.forEach(entry => onToggleSelection(entry.path));
                    } else {
                      entries.forEach(entry => {
                        if (!selectedPaths.has(entry.path)) {
                          onToggleSelection(entry.path);
                        }
                      });
                    }
                  }}
                  className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                />
              </th>
              <th 
                className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer"
                onClick={() => handleSort('path')}
              >
                <div className="flex items-center gap-1">
                  Project Path
                  <SortIcon column="path" />
                </div>
              </th>
              <th 
                className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer"
                onClick={() => handleSort('size')}
              >
                <div className="flex items-center gap-1">
                  Size
                  <SortIcon column="size" />
                </div>
              </th>
              <th 
                className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer"
                onClick={() => handleSort('lastModified')}
              >
                <div className="flex items-center gap-1">
                  Last Modified
                  <SortIcon column="lastModified" />
                </div>
              </th>
              <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {filteredAndSortedEntries.map((entry) => (
              <ResultRow
                key={entry.path}
                entry={entry}
                isSelected={selectedPaths.has(entry.path)}
                onToggleSelection={onToggleSelection}
                onRevealInFinder={onRevealInFinder}
              />
            ))}
          </tbody>
        </table>
        
        {filteredAndSortedEntries.length === 0 && (
          <div className="text-center py-12 text-gray-500">
            {searchTerm ? 'No projects match your search' : 'No node_modules folders found'}
          </div>
        )}
      </div>
    </div>
  );
};

export default ResultsTable;