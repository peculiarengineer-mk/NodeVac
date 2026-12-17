import React from 'react';
import { NodeModulesEntry } from '../types';
import { formatBytes, formatDate, formatPath, getSizeBadge } from '../utils/format';

interface ResultRowProps {
  entry: NodeModulesEntry;
  isSelected: boolean;
  onToggleSelection: (path: string) => void;
  onRevealInFinder: (path: string) => void;
}

const ResultRow: React.FC<ResultRowProps> = ({
  entry,
  isSelected,
  onToggleSelection,
  onRevealInFinder
}) => {
  const sizeBadge = getSizeBadge(entry.sizeBytes);
  const rowColor = entry.ageDays > 30 ? 'bg-yellow-50' : 
                   entry.ageDays < 7 ? 'bg-green-50' : 
                   'bg-white';

  return (
    <tr className={`${rowColor} hover:bg-gray-50 transition-colors`}>
      <td className="px-6 py-4 whitespace-nowrap">
        <input
          type="checkbox"
          checked={isSelected}
          onChange={() => onToggleSelection(entry.path)}
          className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
        />
      </td>
      
      <td className="px-6 py-4">
        <div className="flex items-center">
          <div className="flex-shrink-0">
            <svg className="h-5 w-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z" />
            </svg>
          </div>
          <div className="ml-3">
            <div className="text-sm font-medium text-gray-900">
              {formatPath(entry.projectPath, 60)}
            </div>
            <div className="text-xs text-gray-500">
              {entry.path}
            </div>
          </div>
        </div>
      </td>
      
      <td className="px-6 py-4 whitespace-nowrap">
        <div className="flex items-center gap-2">
          <span className={`text-sm font-medium ${
            entry.isHuge ? 'text-red-600' : 
            entry.isMedium ? 'text-yellow-600' : 
            'text-gray-900'
          }`}>
            {formatBytes(entry.sizeBytes)}
          </span>
          {sizeBadge && (
            <span className={`px-2 py-1 text-xs font-medium rounded-full ${sizeBadge.color}`}>
              {sizeBadge.label}
            </span>
          )}
        </div>
      </td>
      
      <td className="px-6 py-4 whitespace-nowrap">
        <div className="text-sm text-gray-900">
          {formatDate(entry.mtimeMs)}
        </div>
        {entry.ageDays > 30 && (
          <div className="text-xs text-yellow-600">
            Old ({entry.ageDays} days)
          </div>
        )}
        {entry.ageDays < 7 && (
          <div className="text-xs text-green-600">
            Recent
          </div>
        )}
      </td>
      
      <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
        <button
          onClick={() => onRevealInFinder(entry.path)}
          className="text-indigo-600 hover:text-indigo-900 inline-flex items-center gap-1"
          title="Reveal in Finder"
        >
          <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
          </svg>
          Open
        </button>
      </td>
    </tr>
  );
};

export default ResultRow;