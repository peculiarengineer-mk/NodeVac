import React, { useState, useRef, useEffect } from 'react';
import { NodeModulesEntry, ExpandedRowData, PackageDependency, FileTypeBreakdown } from '../types';
import { formatBytes, formatDate, formatPath, getSizeBadge } from '../utils/format';

interface ExpandableRowProps {
  entry: NodeModulesEntry;
  isSelected: boolean;
  isExpanded: boolean;
  onToggleSelection: (path: string) => void;
  onToggleExpansion: (path: string) => void;
  onRevealInFinder: (path: string) => void;
  density: 'comfortable' | 'compact';
  expandedData?: ExpandedRowData;
  onLoadExpandedData?: (path: string) => Promise<ExpandedRowData>;
}

const ExpandableRow: React.FC<ExpandableRowProps> = ({
  entry,
  isSelected,
  isExpanded,
  onToggleSelection,
  onToggleExpansion,
  onRevealInFinder,
  density,
  expandedData,
  onLoadExpandedData,
}) => {
  const [loadingExpanded, setLoadingExpanded] = useState(false);
  const [expandedContent, setExpandedContent] = useState<ExpandedRowData | null>(expandedData || null);
  const expandedRef = useRef<HTMLDivElement>(null);

  const sizeBadge = getSizeBadge(entry.sizeBytes);
  const rowColor = entry.ageDays > 30 ? 'bg-yellow-50' : 
                   entry.ageDays < 7 ? 'bg-green-50' : 
                   'bg-white';

  const rowHeight = density === 'compact' ? 'py-2' : 'py-4';

  // Load expanded data when row is expanded
  useEffect(() => {
    if (isExpanded && !expandedContent && !loadingExpanded && onLoadExpandedData) {
      setLoadingExpanded(true);
      onLoadExpandedData(entry.path)
        .then(setExpandedContent)
        .catch(console.error)
        .finally(() => setLoadingExpanded(false));
    }
  }, [isExpanded, expandedContent, loadingExpanded, onLoadExpandedData, entry.path]);

  const handleKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      onToggleExpansion(entry.path);
    }
  };

  return (
    <>
      {/* Main row */}
      <tr className={`${rowColor} hover:bg-gray-50 transition-colors`}>
        {/* Expand/Collapse + Selection */}
        <td className={`px-6 ${rowHeight} whitespace-nowrap`}>
          <div className="flex items-center gap-2">
            <button
              onClick={() => onToggleExpansion(entry.path)}
              onKeyDown={handleKeyDown}
              className="p-1 text-gray-400 hover:text-gray-600 focus:outline-none focus:ring-2 focus:ring-blue-500 rounded"
              aria-expanded={isExpanded}
              aria-label={isExpanded ? 'Collapse row' : 'Expand row'}
              tabIndex={0}
            >
              <svg 
                className={`w-4 h-4 transition-transform duration-200 ${isExpanded ? 'rotate-90' : ''}`}
                fill="none" 
                stroke="currentColor" 
                viewBox="0 0 24 24"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </button>
            
            <input
              type="checkbox"
              checked={isSelected}
              onChange={() => onToggleSelection(entry.path)}
              className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
              aria-label={`Select ${entry.projectPath}`}
            />
          </div>
        </td>
        
        {/* Project Path */}
        <td className={`px-6 ${rowHeight}`}>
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
              {density === 'comfortable' && (
                <div className="text-xs text-gray-500">
                  {entry.path}
                </div>
              )}
            </div>
          </div>
        </td>
        
        {/* Size */}
        <td className={`px-6 ${rowHeight} whitespace-nowrap`}>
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
        
        {/* Last Modified */}
        <td className={`px-6 ${rowHeight} whitespace-nowrap`}>
          <div className="text-sm text-gray-900">
            {formatDate(entry.mtimeMs)}
          </div>
          {density === 'comfortable' && (
            <>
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
            </>
          )}
        </td>
        
        {/* Actions */}
        <td className={`px-6 ${rowHeight} whitespace-nowrap text-right text-sm font-medium`}>
          <button
            onClick={() => onRevealInFinder(entry.path)}
            className="text-indigo-600 hover:text-indigo-900 inline-flex items-center gap-1"
            title="Reveal in Finder"
          >
            <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
            </svg>
            {density === 'comfortable' && <span>Open</span>}
          </button>
        </td>
      </tr>

      {/* Expanded content */}
      {isExpanded && (
        <tr className={rowColor}>
          <td colSpan={5} className="px-6 py-0">
            <div 
              ref={expandedRef}
              className="overflow-hidden transition-all duration-300 ease-in-out"
              style={{
                maxHeight: isExpanded ? '1000px' : '0px',
                opacity: isExpanded ? 1 : 0,
              }}
            >
              <div className="py-4 border-l-2 border-blue-200 ml-4 pl-4">
                {loadingExpanded ? (
                  <div className="flex items-center justify-center py-8">
                    <div className="flex items-center gap-2 text-gray-500">
                      <svg className="animate-spin h-5 w-5" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                      </svg>
                      Loading details...
                    </div>
                  </div>
                ) : expandedContent ? (
                  <div className="space-y-6">
                    {/* Dependencies */}
                    {expandedContent.dependencies && expandedContent.dependencies.length > 0 && (
                      <div>
                        <h4 className="text-sm font-semibold text-gray-900 mb-3 flex items-center gap-2">
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                          </svg>
                          Package Dependencies ({expandedContent.dependencies.length})
                        </h4>
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                          {expandedContent.dependencies.slice(0, 12).map((dep, index) => (
                            <DependencyCard key={index} dependency={dep} />
                          ))}
                        </div>
                        {expandedContent.dependencies.length > 12 && (
                          <div className="mt-2 text-sm text-gray-500">
                            ... and {expandedContent.dependencies.length - 12} more dependencies
                          </div>
                        )}
                      </div>
                    )}

                    {/* File Types */}
                    {expandedContent.fileTypes && expandedContent.fileTypes.length > 0 && (
                      <div>
                        <h4 className="text-sm font-semibold text-gray-900 mb-3 flex items-center gap-2">
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                          </svg>
                          File Type Breakdown
                        </h4>
                        <div className="space-y-2">
                          {expandedContent.fileTypes.slice(0, 8).map((fileType, index) => (
                            <FileTypeBar key={index} fileType={fileType} totalSize={entry.sizeBytes} />
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Related Files */}
                    {expandedContent.relatedFiles && expandedContent.relatedFiles.length > 0 && (
                      <div>
                        <h4 className="text-sm font-semibold text-gray-900 mb-3 flex items-center gap-2">
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z" />
                          </svg>
                          Related Files ({expandedContent.relatedFiles.length})
                        </h4>
                        <div className="space-y-1">
                          {expandedContent.relatedFiles.slice(0, 5).map((file, index) => (
                            <div key={index} className="text-sm text-gray-600 font-mono">
                              {formatPath(file, 80)}
                            </div>
                          ))}
                          {expandedContent.relatedFiles.length > 5 && (
                            <div className="text-sm text-gray-500">
                              ... and {expandedContent.relatedFiles.length - 5} more files
                            </div>
                          )}
                        </div>
                      </div>
                    )}

                    {/* Modification History */}
                    {expandedContent.modificationHistory && expandedContent.modificationHistory.length > 0 && (
                      <div>
                        <h4 className="text-sm font-semibold text-gray-900 mb-3 flex items-center gap-2">
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                          </svg>
                          Recent Activity
                        </h4>
                        <div className="space-y-2">
                          {expandedContent.modificationHistory.slice(0, 5).map((mod, index) => (
                            <div key={index} className="flex items-center gap-3 text-sm">
                              <div className="text-gray-500">{formatDate(mod.timestamp)}</div>
                              <div className="text-gray-700">{mod.action}</div>
                              {mod.details && <div className="text-gray-500">- {mod.details}</div>}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="py-4 text-center text-gray-500">
                    <p>No additional details available</p>
                    <p className="text-xs mt-1">Click to refresh or check permissions</p>
                  </div>
                )}
              </div>
            </div>
          </td>
        </tr>
      )}
    </>
  );
};

// Helper components
const DependencyCard: React.FC<{ dependency: PackageDependency }> = ({ dependency }) => {
  const typeColors = {
    dependency: 'bg-blue-50 text-blue-700 border-blue-200',
    devDependency: 'bg-yellow-50 text-yellow-700 border-yellow-200',
    peerDependency: 'bg-purple-50 text-purple-700 border-purple-200',
  };

  return (
    <div className="p-3 bg-gray-50 border border-gray-200 rounded-md">
      <div className="flex items-start justify-between">
        <div className="flex-1 min-w-0">
          <div className="text-sm font-medium text-gray-900 truncate">
            {dependency.name}
          </div>
          <div className="text-xs text-gray-500">
            v{dependency.version}
          </div>
        </div>
        <div className="ml-2 text-xs text-gray-600">
          {formatBytes(dependency.size)}
        </div>
      </div>
      <div className="mt-2">
        <span className={`inline-block px-2 py-1 text-xs font-medium border rounded ${typeColors[dependency.type]}`}>
          {dependency.type.replace('Dependency', '')}
        </span>
      </div>
    </div>
  );
};

const FileTypeBar: React.FC<{ fileType: FileTypeBreakdown; totalSize: number }> = ({ fileType, totalSize }) => {
  const percentage = (fileType.size / totalSize) * 100;
  
  return (
    <div className="flex items-center gap-3">
      <div className="w-16 text-sm font-mono text-gray-600">
        {fileType.extension || 'other'}
      </div>
      <div className="flex-1">
        <div className="flex items-center justify-between mb-1">
          <span className="text-sm text-gray-700">{fileType.count} files</span>
          <span className="text-sm text-gray-600">{formatBytes(fileType.size)}</span>
        </div>
        <div className="w-full bg-gray-200 rounded-full h-2">
          <div 
            className="bg-blue-500 h-2 rounded-full transition-all duration-300"
            style={{ width: `${Math.min(percentage, 100)}%` }}
          />
        </div>
      </div>
      <div className="w-12 text-sm text-gray-500 text-right">
        {percentage.toFixed(1)}%
      </div>
    </div>
  );
};

export default ExpandableRow;