import React, { useState, useEffect } from 'react';
import { HistoryItem } from '../types';
import { formatBytes, formatDate } from '../utils/format';

interface HistoryViewProps {
  isOpen: boolean;
  onClose: () => void;
}

const HistoryView: React.FC<HistoryViewProps> = ({ isOpen, onClose }) => {
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  
  useEffect(() => {
    if (isOpen) {
      loadHistory();
    }
  }, [isOpen]);
  
  const loadHistory = async () => {
    setLoading(true);
    try {
      const data = await window.electron?.getHistory() || [];
      setHistory(data);
    } catch (error) {
      console.error('Failed to load history:', error);
    } finally {
      setLoading(false);
    }
  };
  
  const totalFreed = history.reduce((sum, item) => sum + item.bytesFreed, 0);
  const totalFolders = history.reduce((sum, item) => sum + item.count, 0);
  
  if (!isOpen) return null;
  
  return (
    <div className="fixed inset-0 z-50 overflow-y-auto">
      <div className="flex items-center justify-center min-h-screen px-4 pt-4 pb-20 text-center sm:block sm:p-0">
        <div 
          className="fixed inset-0 transition-opacity bg-gray-500 bg-opacity-75"
          onClick={onClose}
        />
        
        <span className="hidden sm:inline-block sm:align-middle sm:h-screen">&#8203;</span>
        
        <div className="inline-block overflow-hidden text-left align-bottom transition-all transform bg-white rounded-lg shadow-xl sm:my-8 sm:align-middle sm:max-w-4xl sm:w-full">
          <div className="px-4 pt-5 pb-4 bg-white sm:p-6">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-2xl font-bold text-gray-900">
                Cleanup History
              </h3>
              <button
                onClick={onClose}
                className="text-gray-400 hover:text-gray-500"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            
            {totalFreed > 0 && (
              <div className="mb-6 p-6 bg-gradient-to-r from-green-50 to-blue-50 rounded-lg">
                <div className="text-center">
                  <p className="text-sm text-gray-600 mb-2">Total Space Freed</p>
                  <p className="text-4xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-green-600 to-blue-600">
                    {formatBytes(totalFreed)}
                  </p>
                  <p className="text-sm text-gray-600 mt-2">
                    {totalFolders} folders cleaned
                  </p>
                </div>
              </div>
            )}
            
            {loading ? (
              <div className="text-center py-12">
                <svg className="animate-spin h-8 w-8 text-blue-600 mx-auto" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                </svg>
                <p className="mt-2 text-gray-500">Loading history...</p>
              </div>
            ) : history.length === 0 ? (
              <div className="text-center py-12">
                <svg className="w-16 h-16 text-gray-300 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <p className="text-gray-500">No cleanup history yet</p>
                <p className="text-sm text-gray-400 mt-2">Your cleanup sessions will appear here</p>
              </div>
            ) : (
              <div className="space-y-3 max-h-96 overflow-y-auto">
                {history.map((item) => (
                  <div key={item.id} className="p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors">
                    <div className="flex justify-between items-start">
                      <div>
                        <p className="text-sm font-medium text-gray-900">
                          {formatDate(item.timestamp)}
                        </p>
                        <p className="text-sm text-gray-500 mt-1">
                          {item.count} {item.count === 1 ? 'folder' : 'folders'} cleaned
                        </p>
                        {item.paths.length > 0 && (
                          <details className="mt-2">
                            <summary className="text-xs text-gray-400 cursor-pointer hover:text-gray-600">
                              View paths
                            </summary>
                            <div className="mt-2 text-xs text-gray-500 max-h-20 overflow-y-auto">
                              {item.paths.slice(0, 5).map((path, idx) => (
                                <div key={idx} className="truncate">• {path}</div>
                              ))}
                              {item.paths.length > 5 && (
                                <div className="text-gray-400">...and {item.paths.length - 5} more</div>
                              )}
                            </div>
                          </details>
                        )}
                      </div>
                      <div className="text-right">
                        <p className="text-lg font-semibold text-green-600">
                          {formatBytes(item.bytesFreed)}
                        </p>
                        <p className="text-xs text-gray-500">freed</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default HistoryView;