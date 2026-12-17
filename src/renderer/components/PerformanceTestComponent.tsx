import React, { useState, useMemo, useCallback } from 'react';
import { NodeModulesEntry } from '../types';
import EnhancedResultsTable from './EnhancedResultsTable';

interface PerformanceTestComponentProps {
  onRevealInFinder?: (path: string) => void;
  onDelete?: () => void;
  onExport?: () => void;
  onIgnore?: () => void;
}

const PerformanceTestComponent: React.FC<PerformanceTestComponentProps> = ({
  onRevealInFinder = () => console.log('Reveal in finder'),
  onDelete = () => console.log('Delete selected'),
  onExport = () => console.log('Export selected'),
  onIgnore = () => console.log('Ignore selected'),
}) => {
  const [datasetSize, setDatasetSize] = useState(100);
  const [selectedPaths, setSelectedPaths] = useState<Set<string>>(new Set());

  // Generate mock data for performance testing
  const mockEntries = useMemo((): NodeModulesEntry[] => {
    console.time('Generate mock data');
    
    const projectNames = [
      'my-web-app', 'backend-api', 'mobile-app', 'desktop-client', 'shared-lib',
      'ui-components', 'data-utils', 'auth-service', 'payment-gateway', 'analytics',
      'cms-admin', 'blog-engine', 'e-commerce', 'chat-app', 'video-platform',
      'social-network', 'file-storage', 'image-processor', 'notification-service', 'logger'
    ];

    const dependencies = [
      'react', 'vue', 'angular', 'svelte', 'express', 'fastify', 'koa',
      'lodash', 'axios', 'moment', 'dayjs', 'webpack', 'vite', 'rollup',
      'typescript', 'babel', 'eslint', 'prettier', 'jest', 'vitest',
      'tailwindcss', 'styled-components', 'emotion', 'material-ui', 'antd'
    ];

    const entries: NodeModulesEntry[] = [];

    for (let i = 0; i < datasetSize; i++) {
      const projectName = projectNames[i % projectNames.length];
      const depName = dependencies[Math.floor(Math.random() * dependencies.length)];
      
      // Generate realistic size distribution
      const sizeMultiplier = Math.random();
      let sizeBytes: number;
      if (sizeMultiplier < 0.6) {
        // 60% small packages (1-50MB)
        sizeBytes = Math.floor(Math.random() * 49 + 1) * 1024 * 1024;
      } else if (sizeMultiplier < 0.85) {
        // 25% medium packages (50-500MB)
        sizeBytes = Math.floor(Math.random() * 450 + 50) * 1024 * 1024;
      } else {
        // 15% large packages (500MB-2GB)
        sizeBytes = Math.floor(Math.random() * 1536 + 512) * 1024 * 1024;
      }

      // Generate realistic age distribution
      const ageDays = Math.floor(Math.random() * 365) + 1;
      const mtimeMs = Date.now() - (ageDays * 24 * 60 * 60 * 1000);
      
      const path = `/Users/developer/projects/${projectName}_${i}/node_modules/${depName}_${Math.floor(Math.random() * 100)}`;
      const projectPath = `/Users/developer/projects/${projectName}_${i}`;

      entries.push({
        path,
        projectPath,
        sizeBytes,
        mtimeMs,
        lastAccessMs: mtimeMs + Math.floor(Math.random() * 86400000), // Random access within a day
        isHuge: sizeBytes > 1024 * 1024 * 1024, // >1GB
        isMedium: sizeBytes > 500 * 1024 * 1024 && sizeBytes <= 1024 * 1024 * 1024, // 500MB-1GB
        ageDays,
      });
    }

    console.timeEnd('Generate mock data');
    return entries;
  }, [datasetSize]);

  const handleToggleSelection = useCallback((path: string) => {
    setSelectedPaths(prev => {
      const newSet = new Set(prev);
      if (newSet.has(path)) {
        newSet.delete(path);
      } else {
        newSet.add(path);
      }
      return newSet;
    });
  }, []);

  const handleBulkSelect = useCallback((count: number) => {
    const paths = mockEntries.slice(0, count).map(entry => entry.path);
    setSelectedPaths(new Set(paths));
  }, [mockEntries]);

  const clearSelection = useCallback(() => {
    setSelectedPaths(new Set());
  }, []);

  // Performance metrics
  const totalSize = useMemo(() => {
    return mockEntries.reduce((sum, entry) => sum + entry.sizeBytes, 0);
  }, [mockEntries]);

  const selectedSize = useMemo(() => {
    return mockEntries
      .filter(entry => selectedPaths.has(entry.path))
      .reduce((sum, entry) => sum + entry.sizeBytes, 0);
  }, [mockEntries, selectedPaths]);

  const formatBytes = (bytes: number): string => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return `${parseFloat((bytes / Math.pow(k, i)).toFixed(2))} ${sizes[i]}`;
  };

  return (
    <div className="p-6 bg-gray-50 min-h-screen">
      <div className="max-w-7xl mx-auto">
        {/* Performance Test Controls */}
        <div className="bg-white rounded-lg shadow-sm p-6 mb-6">
          <h1 className="text-2xl font-bold text-gray-900 mb-4">
            NodeVac Enhanced Results Table - Performance Test
          </h1>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Dataset Size
              </label>
              <select
                value={datasetSize}
                onChange={(e) => setDatasetSize(Number(e.target.value))}
                className="block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
              >
                <option value={100}>100 rows</option>
                <option value={500}>500 rows</option>
                <option value={1000}>1,000 rows</option>
                <option value={2000}>2,000 rows</option>
                <option value={5000}>5,000 rows</option>
                <option value={10000}>10,000 rows</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Quick Selection
              </label>
              <div className="flex gap-2">
                <button
                  onClick={() => handleBulkSelect(100)}
                  className="px-3 py-2 text-sm bg-blue-100 text-blue-700 border border-blue-200 rounded hover:bg-blue-200"
                >
                  Select 100
                </button>
                <button
                  onClick={() => handleBulkSelect(500)}
                  className="px-3 py-2 text-sm bg-blue-100 text-blue-700 border border-blue-200 rounded hover:bg-blue-200"
                >
                  Select 500
                </button>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Performance Metrics
              </label>
              <div className="text-sm text-gray-600">
                <div>Total: {mockEntries.length.toLocaleString()} items</div>
                <div>Size: {formatBytes(totalSize)}</div>
                <div>Selected: {selectedPaths.size.toLocaleString()}</div>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Actions
              </label>
              <div className="flex gap-2">
                <button
                  onClick={clearSelection}
                  className="px-3 py-2 text-sm bg-gray-100 text-gray-700 border border-gray-300 rounded hover:bg-gray-200"
                >
                  Clear
                </button>
                <button
                  onClick={() => console.time('Render performance')}
                  className="px-3 py-2 text-sm bg-green-100 text-green-700 border border-green-200 rounded hover:bg-green-200"
                >
                  Start Timer
                </button>
              </div>
            </div>
          </div>

          {/* Performance Tips */}
          <div className="bg-yellow-50 border border-yellow-200 rounded-md p-4">
            <h3 className="text-sm font-medium text-yellow-800 mb-2">
              Performance Tips for Testing:
            </h3>
            <ul className="text-sm text-yellow-700 space-y-1">
              <li>• Open browser DevTools to monitor performance</li>
              <li>• Test sorting with large datasets (1000+ rows)</li>
              <li>• Try multi-selection and bulk operations</li>
              <li>• Test row expansion with many items expanded</li>
              <li>• Monitor memory usage during heavy operations</li>
              <li>• Test keyboard shortcuts with large datasets</li>
            </ul>
          </div>
        </div>

        {/* Enhanced Results Table */}
        <div className="bg-white rounded-lg shadow-sm">
          <EnhancedResultsTable
            entries={mockEntries}
            selectedPaths={selectedPaths}
            onToggleSelection={handleToggleSelection}
            onRevealInFinder={onRevealInFinder}
            onDelete={onDelete}
            onExport={onExport}
            onIgnore={onIgnore}
            floatingToolbar={false}
          />
        </div>

        {/* Performance Monitor */}
        <div className="mt-6 bg-white rounded-lg shadow-sm p-4">
          <h3 className="text-lg font-medium text-gray-900 mb-3">Performance Monitor</h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
            <div>
              <div className="text-gray-500">Total Items</div>
              <div className="font-semibold">{mockEntries.length.toLocaleString()}</div>
            </div>
            <div>
              <div className="text-gray-500">Selected</div>
              <div className="font-semibold">{selectedPaths.size.toLocaleString()}</div>
            </div>
            <div>
              <div className="text-gray-500">Total Size</div>
              <div className="font-semibold">{formatBytes(totalSize)}</div>
            </div>
            <div>
              <div className="text-gray-500">Selected Size</div>
              <div className="font-semibold">{formatBytes(selectedSize)}</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PerformanceTestComponent;