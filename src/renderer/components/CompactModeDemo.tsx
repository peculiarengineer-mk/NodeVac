import React from 'react';
import { useCompactMode } from '../contexts/CompactModeContext';
import CompactModeToggle from './CompactModeToggle';
import {
  ViewColumnsIcon,
  Squares2X2Icon,
  RectangleGroupIcon,
  AdjustmentsHorizontalIcon,
  ChartBarIcon,
  TableCellsIcon
} from '@heroicons/react/24/outline';

const CompactModeDemo: React.FC = () => {
  const { density, settings, isCompactMode } = useCompactMode();

  const demoData = [
    { id: 1, name: 'Project Alpha', size: '245 MB', modified: '2024-01-15', status: 'Active' },
    { id: 2, name: 'Beta Module', size: '128 MB', modified: '2024-01-14', status: 'Pending' },
    { id: 3, name: 'Gamma Service', size: '512 MB', modified: '2024-01-13', status: 'Active' },
    { id: 4, name: 'Delta Package', size: '89 MB', modified: '2024-01-12', status: 'Archived' },
    { id: 5, name: 'Epsilon Library', size: '333 MB', modified: '2024-01-11', status: 'Active' }
  ];

  return (
    <div className="p-6 max-w-6xl mx-auto">
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-8">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center">
            <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-pink-600 rounded-lg flex items-center justify-center mr-4">
              <AdjustmentsHorizontalIcon className="w-6 h-6 text-white" />
            </div>
            <div>
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
                Compact Mode Demo
              </h2>
              <p className="text-gray-600 dark:text-gray-400">
                Adjust display density for optimal viewing
              </p>
            </div>
          </div>
          <CompactModeToggle showLabel={true} />
        </div>

        {/* Current Settings Display */}
        <div className="bg-gray-50 dark:bg-gray-900 rounded-lg p-6 mb-6">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
            Current Settings
          </h3>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            <div className="flex items-center">
              <div className={`
                w-3 h-3 rounded-full mr-2
                ${density === 'compact' ? 'bg-green-500' : 
                  density === 'spacious' ? 'bg-blue-500' : 'bg-yellow-500'}
              `} />
              <span className="text-sm text-gray-700 dark:text-gray-300">
                Density: <strong>{density}</strong>
              </span>
            </div>
            <div className="flex items-center">
              <div className={`
                w-3 h-3 rounded-full mr-2
                ${settings.reducedAnimations ? 'bg-green-500' : 'bg-gray-400'}
              `} />
              <span className="text-sm text-gray-700 dark:text-gray-300">
                Reduced Animations: <strong>{settings.reducedAnimations ? 'On' : 'Off'}</strong>
              </span>
            </div>
            <div className="flex items-center">
              <div className={`
                w-3 h-3 rounded-full mr-2
                ${settings.condensedHeaders ? 'bg-green-500' : 'bg-gray-400'}
              `} />
              <span className="text-sm text-gray-700 dark:text-gray-300">
                Condensed Headers: <strong>{settings.condensedHeaders ? 'On' : 'Off'}</strong>
              </span>
            </div>
            <div className="flex items-center">
              <div className={`
                w-3 h-3 rounded-full mr-2
                ${settings.minimalBorders ? 'bg-green-500' : 'bg-gray-400'}
              `} />
              <span className="text-sm text-gray-700 dark:text-gray-300">
                Minimal Borders: <strong>{settings.minimalBorders ? 'On' : 'Off'}</strong>
              </span>
            </div>
            <div className="flex items-center">
              <div className={`
                w-3 h-3 rounded-full mr-2
                ${settings.compactFonts ? 'bg-green-500' : 'bg-gray-400'}
              `} />
              <span className="text-sm text-gray-700 dark:text-gray-300">
                Compact Fonts: <strong>{settings.compactFonts ? 'On' : 'Off'}</strong>
              </span>
            </div>
            <div className="flex items-center">
              <div className={`
                w-3 h-3 rounded-full mr-2
                ${settings.hideDescriptions ? 'bg-green-500' : 'bg-gray-400'}
              `} />
              <span className="text-sm text-gray-700 dark:text-gray-300">
                Hide Descriptions: <strong>{settings.hideDescriptions ? 'On' : 'Off'}</strong>
              </span>
            </div>
          </div>
        </div>

        {/* Density Comparison */}
        <div className="mb-6">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
            Density Comparison
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className={`
              border rounded-lg p-4 
              ${density === 'comfortable' ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20' : 'border-gray-200 dark:border-gray-700'}
            `}>
              <ViewColumnsIcon className="w-8 h-8 mb-2 text-gray-600 dark:text-gray-400" />
              <h4 className="font-semibold text-gray-900 dark:text-white">Comfortable</h4>
              <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                Default spacing with optimal readability
              </p>
              <ul className="text-xs text-gray-500 dark:text-gray-500 mt-2 space-y-1">
                <li>• Standard font sizes</li>
                <li>• Normal padding</li>
                <li>• Full descriptions</li>
              </ul>
            </div>
            
            <div className={`
              border rounded-lg p-4 
              ${density === 'compact' ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20' : 'border-gray-200 dark:border-gray-700'}
            `}>
              <Squares2X2Icon className="w-8 h-8 mb-2 text-gray-600 dark:text-gray-400" />
              <h4 className="font-semibold text-gray-900 dark:text-white">Compact</h4>
              <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                More content in less space
              </p>
              <ul className="text-xs text-gray-500 dark:text-gray-500 mt-2 space-y-1">
                <li>• Smaller fonts</li>
                <li>• Reduced padding</li>
                <li>• Hidden descriptions</li>
              </ul>
            </div>
            
            <div className={`
              border rounded-lg p-4 
              ${density === 'spacious' ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20' : 'border-gray-200 dark:border-gray-700'}
            `}>
              <RectangleGroupIcon className="w-8 h-8 mb-2 text-gray-600 dark:text-gray-400" />
              <h4 className="font-semibold text-gray-900 dark:text-white">Spacious</h4>
              <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                Extra breathing room for clarity
              </p>
              <ul className="text-xs text-gray-500 dark:text-gray-500 mt-2 space-y-1">
                <li>• Larger fonts</li>
                <li>• Extra padding</li>
                <li>• Enhanced spacing</li>
              </ul>
            </div>
          </div>
        </div>

        {/* Sample Components */}
        <div className="space-y-6">
          <div>
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
              Sample Components
            </h3>

            {/* Buttons */}
            <div className="mb-4">
              <h4 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Buttons</h4>
              <div className="flex items-center space-x-2">
                <button className="btn btn-primary px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700">
                  Primary
                </button>
                <button className="btn btn-secondary px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700">
                  Secondary
                </button>
                <button className="btn btn-sm px-3 py-1 text-sm bg-gray-200 dark:bg-gray-700 rounded hover:bg-gray-300 dark:hover:bg-gray-600">
                  Small
                </button>
              </div>
            </div>

            {/* Form Elements */}
            <div className="mb-4">
              <h4 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Form Elements</h4>
              <div className="flex items-center space-x-2">
                <input
                  type="text"
                  placeholder="Text input"
                  className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700"
                />
                <select className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700">
                  <option>Select option</option>
                  <option>Option 1</option>
                  <option>Option 2</option>
                </select>
              </div>
            </div>

            {/* Table */}
            <div className="mb-4">
              <h4 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Data Table</h4>
              <div className="overflow-x-auto">
                <table className="w-full border-collapse">
                  <thead>
                    <tr className="border-b border-gray-200 dark:border-gray-700">
                      <th className="text-left p-2 font-medium text-gray-900 dark:text-white">Name</th>
                      <th className="text-left p-2 font-medium text-gray-900 dark:text-white">Size</th>
                      <th className="text-left p-2 font-medium text-gray-900 dark:text-white">Modified</th>
                      <th className="text-left p-2 font-medium text-gray-900 dark:text-white">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {demoData.map(item => (
                      <tr key={item.id} className="border-b border-gray-100 dark:border-gray-800">
                        <td className="p-2 text-gray-900 dark:text-gray-100">{item.name}</td>
                        <td className="p-2 text-gray-600 dark:text-gray-400">{item.size}</td>
                        <td className="p-2 text-gray-600 dark:text-gray-400">{item.modified}</td>
                        <td className="p-2">
                          <span className={`
                            px-2 py-1 text-xs rounded-full
                            ${item.status === 'Active' ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400' :
                              item.status === 'Pending' ? 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400' :
                              'bg-gray-100 text-gray-700 dark:bg-gray-900/30 dark:text-gray-400'}
                          `}>
                            {item.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Cards */}
            <div className="mb-4">
              <h4 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Cards</h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="card p-4 border border-gray-200 dark:border-gray-700 rounded-lg">
                  <div className="flex items-center mb-2">
                    <ChartBarIcon className="w-5 h-5 mr-2 text-blue-600" />
                    <h5 className="font-semibold text-gray-900 dark:text-white">Statistics</h5>
                  </div>
                  <p className="description text-sm text-gray-600 dark:text-gray-400">
                    View detailed analytics and performance metrics
                  </p>
                  <div className="mt-3 text-2xl font-bold text-gray-900 dark:text-white">
                    1,234
                  </div>
                </div>
                
                <div className="card p-4 border border-gray-200 dark:border-gray-700 rounded-lg">
                  <div className="flex items-center mb-2">
                    <TableCellsIcon className="w-5 h-5 mr-2 text-green-600" />
                    <h5 className="font-semibold text-gray-900 dark:text-white">Data Points</h5>
                  </div>
                  <p className="description text-sm text-gray-600 dark:text-gray-400">
                    Processed entries and records
                  </p>
                  <div className="mt-3 text-2xl font-bold text-gray-900 dark:text-white">
                    5,678
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Tips */}
        <div className="mt-6 p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
          <h4 className="font-semibold text-blue-900 dark:text-blue-100 mb-2">
            Tips for Using Compact Mode
          </h4>
          <ul className="text-sm text-blue-700 dark:text-blue-300 space-y-1">
            <li>• Use <strong>Compact</strong> mode when working with large datasets</li>
            <li>• Switch to <strong>Spacious</strong> mode for better readability during reviews</li>
            <li>• Toggle with <kbd className="px-2 py-0.5 bg-blue-100 dark:bg-blue-800 rounded text-xs">Ctrl+Alt+D</kbd> for quick density changes</li>
            <li>• Your preference is saved automatically</li>
          </ul>
        </div>
      </div>
    </div>
  );
};

export default CompactModeDemo;