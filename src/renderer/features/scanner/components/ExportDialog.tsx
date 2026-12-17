import React, { useState } from 'react';

interface ExportDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onExport: (format: 'json' | 'csv' | 'html') => void;
  resultCount: number;
}

export const ExportDialog: React.FC<ExportDialogProps> = ({ 
  isOpen, 
  onClose, 
  onExport, 
  resultCount 
}) => {
  const [format, setFormat] = useState<'json' | 'csv' | 'html'>('json');

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50">
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl p-6 w-96">
        <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
          Export Results
        </h2>
        
        <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
          Export {resultCount} {resultCount === 1 ? 'item' : 'items'}
        </p>

        <div className="space-y-3 mb-6">
          <label className="flex items-center">
            <input
              type="radio"
              value="json"
              checked={format === 'json'}
              onChange={(e) => setFormat(e.target.value as any)}
              className="mr-2"
            />
            <span className="text-sm text-gray-700 dark:text-gray-300">
              JSON - JavaScript Object Notation
            </span>
          </label>
          
          <label className="flex items-center">
            <input
              type="radio"
              value="csv"
              checked={format === 'csv'}
              onChange={(e) => setFormat(e.target.value as any)}
              className="mr-2"
            />
            <span className="text-sm text-gray-700 dark:text-gray-300">
              CSV - Comma Separated Values
            </span>
          </label>
          
          <label className="flex items-center">
            <input
              type="radio"
              value="html"
              checked={format === 'html'}
              onChange={(e) => setFormat(e.target.value as any)}
              className="mr-2"
            />
            <span className="text-sm text-gray-700 dark:text-gray-300">
              HTML - Web Page Report
            </span>
          </label>
        </div>

        <div className="flex justify-end space-x-2">
          <button
            onClick={onClose}
            className="px-4 py-2 text-gray-700 dark:text-gray-300 bg-gray-200 dark:bg-gray-700 rounded-lg hover:bg-gray-300 dark:hover:bg-gray-600"
          >
            Cancel
          </button>
          <button
            onClick={() => onExport(format)}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            Export
          </button>
        </div>
      </div>
    </div>
  );
};