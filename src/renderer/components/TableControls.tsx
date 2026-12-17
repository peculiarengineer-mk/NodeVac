import React, { useState, useRef, useEffect } from 'react';
import { TableDensity, ColumnConfig } from '../types';

interface TableControlsProps {
  density: TableDensity;
  onDensityChange: (density: TableDensity) => void;
  columns: ColumnConfig[];
  onColumnsChange: (columns: ColumnConfig[]) => void;
  onExpandAll: () => void;
  onCollapseAll: () => void;
  expandedCount: number;
  totalCount: number;
}

const TableControls: React.FC<TableControlsProps> = ({
  density,
  onDensityChange,
  columns,
  onColumnsChange,
  onExpandAll,
  onCollapseAll,
  expandedCount,
  totalCount,
}) => {
  const [showColumnConfig, setShowColumnConfig] = useState(false);
  const [draggedColumn, setDraggedColumn] = useState<string | null>(null);
  const columnConfigRef = useRef<HTMLDivElement>(null);

  // Close column config on outside click
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (columnConfigRef.current && !columnConfigRef.current.contains(event.target as Node)) {
        setShowColumnConfig(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleColumnVisibilityToggle = (columnKey: string) => {
    const updatedColumns = columns.map(col =>
      col.key === columnKey ? { ...col, visible: !col.visible } : col
    );
    onColumnsChange(updatedColumns);
  };

  const handleColumnReorder = (fromIndex: number, toIndex: number) => {
    const reorderedColumns = [...columns];
    const [movedColumn] = reorderedColumns.splice(fromIndex, 1);
    reorderedColumns.splice(toIndex, 0, movedColumn);
    
    // Update order property
    const updatedColumns = reorderedColumns.map((col, index) => ({
      ...col,
      order: index,
    }));
    
    onColumnsChange(updatedColumns);
  };

  const handleDragStart = (columnKey: string, index: number) => {
    setDraggedColumn(columnKey);
  };

  const handleDragEnd = () => {
    setDraggedColumn(null);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDrop = (e: React.DragEvent, targetIndex: number) => {
    e.preventDefault();
    if (!draggedColumn) return;

    const draggedIndex = columns.findIndex(col => col.key === draggedColumn);
    if (draggedIndex !== -1 && draggedIndex !== targetIndex) {
      handleColumnReorder(draggedIndex, targetIndex);
    }
    setDraggedColumn(null);
  };

  const visibleColumns = columns.filter(col => col.visible);
  const hiddenColumns = columns.filter(col => !col.visible);

  return (
    <div className="flex items-center gap-4 p-4 bg-white border-b border-gray-200">
      {/* Density Control */}
      <div className="flex items-center gap-2">
        <label className="text-sm font-medium text-gray-700">Density:</label>
        <div className="flex items-center border border-gray-300 rounded-md">
          <button
            onClick={() => onDensityChange('comfortable')}
            className={`px-3 py-1 text-sm font-medium transition-colors ${
              density === 'comfortable'
                ? 'bg-blue-100 text-blue-700'
                : 'text-gray-700 hover:bg-gray-50'
            } rounded-l-md`}
            title="Comfortable density (48px rows)"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} 
                d="M4 6h16M4 10h16M4 14h16M4 18h16" 
              />
            </svg>
          </button>
          <button
            onClick={() => onDensityChange('compact')}
            className={`px-3 py-1 text-sm font-medium transition-colors ${
              density === 'compact'
                ? 'bg-blue-100 text-blue-700'
                : 'text-gray-700 hover:bg-gray-50'
            } rounded-r-md border-l border-gray-300`}
            title="Compact density (36px rows)"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} 
                d="M4 8h16M4 12h16M4 16h16" 
              />
            </svg>
          </button>
        </div>
      </div>

      {/* Expand/Collapse All */}
      <div className="flex items-center gap-2">
        <button
          onClick={onExpandAll}
          className="inline-flex items-center gap-1 px-3 py-1 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500"
          title="Expand all rows (Ctrl+E)"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
          Expand All
        </button>
        
        {expandedCount > 0 && (
          <button
            onClick={onCollapseAll}
            className="inline-flex items-center gap-1 px-3 py-1 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500"
            title="Collapse all rows (Ctrl+Shift+E)"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 15l7-7 7 7" />
            </svg>
            Collapse All ({expandedCount})
          </button>
        )}
      </div>

      {/* Column Configuration */}
      <div className="relative" ref={columnConfigRef}>
        <button
          onClick={() => setShowColumnConfig(!showColumnConfig)}
          className="inline-flex items-center gap-2 px-3 py-1 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} 
              d="M9 17V7m0 10a2 2 0 01-2 2H5a2 2 0 01-2-2V7a2 2 0 012-2h2a2 2 0 012 2m0 10a2 2 0 002 2h2a2 2 0 002-2M9 7a2 2 0 012-2h2a2 2 0 012 2m0 10V7m0 10a2 2 0 002 2h2a2 2 0 002-2V7a2 2 0 00-2-2h-2a2 2 0 00-2 2" 
            />
          </svg>
          Columns
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
        </button>

        {showColumnConfig && (
          <div className="absolute z-50 mt-2 w-80 bg-white border border-gray-200 rounded-lg shadow-lg">
            <div className="p-4">
              <h3 className="text-sm font-semibold text-gray-900 mb-4">Configure Columns</h3>
              
              {/* Visible Columns */}
              <div className="mb-4">
                <h4 className="text-xs font-medium text-gray-700 uppercase tracking-wider mb-2">
                  Visible Columns ({visibleColumns.length})
                </h4>
                <div className="space-y-1">
                  {visibleColumns.map((column, index) => (
                    <div
                      key={column.key}
                      draggable
                      onDragStart={() => handleDragStart(column.key, index)}
                      onDragEnd={handleDragEnd}
                      onDragOver={handleDragOver}
                      onDrop={(e) => handleDrop(e, index)}
                      className={`flex items-center gap-3 p-2 rounded-md border transition-colors cursor-move ${
                        draggedColumn === column.key
                          ? 'bg-blue-50 border-blue-200'
                          : 'bg-gray-50 border-gray-200 hover:bg-gray-100'
                      }`}
                    >
                      <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 8h16M4 16h16" />
                      </svg>
                      
                      <input
                        type="checkbox"
                        checked={column.visible}
                        onChange={() => handleColumnVisibilityToggle(column.key)}
                        className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                      />
                      
                      <span className="flex-1 text-sm text-gray-700">
                        {column.label}
                      </span>
                      
                      {column.pinned && (
                        <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                        </svg>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* Hidden Columns */}
              {hiddenColumns.length > 0 && (
                <div className="mb-4">
                  <h4 className="text-xs font-medium text-gray-700 uppercase tracking-wider mb-2">
                    Hidden Columns ({hiddenColumns.length})
                  </h4>
                  <div className="space-y-1">
                    {hiddenColumns.map((column) => (
                      <div
                        key={column.key}
                        className="flex items-center gap-3 p-2 bg-gray-25 rounded-md border border-gray-200"
                      >
                        <div className="w-4 h-4" /> {/* Placeholder for drag handle */}
                        
                        <input
                          type="checkbox"
                          checked={column.visible}
                          onChange={() => handleColumnVisibilityToggle(column.key)}
                          className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                        />
                        
                        <span className="flex-1 text-sm text-gray-500">
                          {column.label}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Column Presets */}
              <div className="pt-4 border-t border-gray-200">
                <h4 className="text-xs font-medium text-gray-700 uppercase tracking-wider mb-2">
                  Presets
                </h4>
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={() => {
                      const minimalColumns = columns.map(col => ({
                        ...col,
                        visible: ['select', 'project', 'size', 'actions'].includes(col.key),
                      }));
                      onColumnsChange(minimalColumns);
                    }}
                    className="px-3 py-1 text-xs font-medium text-gray-700 bg-white border border-gray-300 rounded hover:bg-gray-50"
                  >
                    Minimal
                  </button>
                  
                  <button
                    onClick={() => {
                      const standardColumns = columns.map(col => ({
                        ...col,
                        visible: !['path'].includes(col.key), // Hide only path column
                      }));
                      onColumnsChange(standardColumns);
                    }}
                    className="px-3 py-1 text-xs font-medium text-gray-700 bg-white border border-gray-300 rounded hover:bg-gray-50"
                  >
                    Standard
                  </button>
                  
                  <button
                    onClick={() => {
                      const detailedColumns = columns.map(col => ({
                        ...col,
                        visible: true,
                      }));
                      onColumnsChange(detailedColumns);
                    }}
                    className="px-3 py-1 text-xs font-medium text-gray-700 bg-white border border-gray-300 rounded hover:bg-gray-50"
                  >
                    Detailed
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Row count indicator */}
      <div className="ml-auto text-sm text-gray-500">
        {totalCount.toLocaleString()} items
        {expandedCount > 0 && (
          <span className="ml-2 text-blue-600">
            {expandedCount} expanded
          </span>
        )}
      </div>
    </div>
  );
};

export default TableControls;