import React from 'react';
import { NodeModulesEntry } from '../types';
import { formatBytes } from '../utils/format';

interface SelectionToolbarProps {
  entries: NodeModulesEntry[];
  selectedPaths: Set<string>;
  onSelectAllOld: () => void;
  onSelectAllExceptRecent: () => void;
  onSelectAllHuge: () => void;
  onClearSelection: () => void;
  onDelete: () => void;
}

const SelectionToolbar: React.FC<SelectionToolbarProps> = ({
  entries,
  selectedPaths,
  onSelectAllOld,
  onSelectAllExceptRecent,
  onSelectAllHuge,
  onClearSelection,
  onDelete
}) => {
  const selectedSize = entries
    .filter(entry => selectedPaths.has(entry.path))
    .reduce((sum, entry) => sum + entry.sizeBytes, 0);

  const oldCount = entries.filter(e => e.ageDays > 30).length;
  const recentCount = entries.filter(e => e.ageDays <= 7).length;
  const hugeCount = entries.filter(e => e.isHuge).length;

  return (
    <div className="bg-white rounded-lg shadow-md p-4 mb-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap gap-2">
          <button
            onClick={onSelectAllOld}
            disabled={oldCount === 0}
            className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <div className="flex items-center gap-2">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              Select All Old ({oldCount})
            </div>
          </button>
          
          <button
            onClick={onSelectAllExceptRecent}
            disabled={entries.length - recentCount === 0}
            className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <div className="flex items-center gap-2">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              Except Recent ({entries.length - recentCount})
            </div>
          </button>
          
          <button
            onClick={onSelectAllHuge}
            disabled={hugeCount === 0}
            className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <div className="flex items-center gap-2">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 6l3 1m0 0l-3 9a5.002 5.002 0 006.001 0M6 7l3 9M6 7l6-2m6 2l3-1m-3 1l-3 9a5.002 5.002 0 006.001 0M18 7l3 9m-3-9l-6-2m0-2v2m0 16V5m0 16H9m3 0h3" />
              </svg>
              Select Huge ({hugeCount})
            </div>
          </button>
          
          {selectedPaths.size > 0 && (
            <button
              onClick={onClearSelection}
              className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              Clear Selection
            </button>
          )}
        </div>
        
        <div className="flex items-center gap-4">
          {selectedPaths.size > 0 && (
            <>
              <div className="text-sm">
                <span className="font-medium text-gray-900">
                  {selectedPaths.size} selected
                </span>
                <span className="text-gray-500 ml-2">
                  ({formatBytes(selectedSize)})
                </span>
              </div>
              
              <button
                onClick={onDelete}
                className="px-6 py-2 bg-red-600 text-white font-medium rounded-md hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-500 transition-colors"
              >
                <div className="flex items-center gap-2">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                  </svg>
                  Free Up Space
                </div>
              </button>
            </>
          )}
        </div>
      </div>
      
      {entries.length > 0 && (
        <div className="mt-4 pt-4 border-t border-gray-200">
          <div className="flex justify-between text-sm">
            <div className="text-gray-500">
              Total: {entries.length} folders
            </div>
            <div className="text-gray-900 font-medium">
              {formatBytes(entries.reduce((sum, e) => sum + e.sizeBytes, 0))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default SelectionToolbar;