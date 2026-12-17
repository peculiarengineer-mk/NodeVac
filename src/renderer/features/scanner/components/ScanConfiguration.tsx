import React, { useState } from 'react';
import { ScanOptions } from '../types';

interface ScanConfigurationProps {
  onScan: (options: ScanOptions) => void;
  isScanning: boolean;
}

export const ScanConfiguration: React.FC<ScanConfigurationProps> = ({ onScan, isScanning }) => {
  const [basePath, setBasePath] = useState(process.cwd ? process.cwd() : '/');
  const [patterns, setPatterns] = useState('**/*');
  const [ignorePatterns, setIgnorePatterns] = useState('**/node_modules/**\n**/.git/**');
  const [options, setOptions] = useState<Partial<ScanOptions>>({
    deep: 10,
    followSymlinks: false,
    showHidden: false,
    onlyFiles: false,
    onlyDirectories: false
  });

  const presetPatterns = [
    { label: 'All Files', value: '**/*' },
    { label: 'JavaScript', value: '**/*.{js,jsx,mjs}' },
    { label: 'TypeScript', value: '**/*.{ts,tsx}' },
    { label: 'Web Files', value: '**/*.{html,css,js,jsx,ts,tsx}' },
    { label: 'Images', value: '**/*.{jpg,jpeg,png,gif,svg,webp}' },
    { label: 'Documents', value: '**/*.{pdf,doc,docx,txt,md}' },
    { label: 'Config Files', value: '**/*.{json,yaml,yml,toml,ini}' }
  ];

  const handleScan = () => {
    onScan({
      basePath,
      patterns: patterns.split('\n').filter(p => p.trim()),
      ignore: ignorePatterns.split('\n').filter(p => p.trim()),
      ...options
    });
  };

  const handleSelectPath = async () => {
    const result = await window.api?.dialog?.showOpenDialog({
      properties: ['openDirectory']
    });
    
    if (result && !result.canceled && result.filePaths[0]) {
      setBasePath(result.filePaths[0]);
    }
  };

  return (
    <div className="p-4 space-y-4">
      <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Scan Configuration</h2>
      
      <div>
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
          Base Path
        </label>
        <div className="flex space-x-2">
          <input
            type="text"
            value={basePath}
            onChange={(e) => setBasePath(e.target.value)}
            className="flex-1 px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
          />
          <button
            onClick={handleSelectPath}
            className="px-3 py-2 bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-300 dark:hover:bg-gray-600"
          >
            Browse
          </button>
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
          Patterns (one per line)
        </label>
        <select
          onChange={(e) => setPatterns(e.target.value)}
          className="w-full px-3 py-2 mb-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
        >
          <option value="">Select preset...</option>
          {presetPatterns.map(preset => (
            <option key={preset.value} value={preset.value}>
              {preset.label}
            </option>
          ))}
        </select>
        <textarea
          value={patterns}
          onChange={(e) => setPatterns(e.target.value)}
          rows={3}
          className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
          placeholder="e.g., **/*.js"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
          Ignore Patterns (one per line)
        </label>
        <textarea
          value={ignorePatterns}
          onChange={(e) => setIgnorePatterns(e.target.value)}
          rows={3}
          className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
          placeholder="e.g., **/node_modules/**"
        />
      </div>

      <div className="space-y-2">
        <label className="flex items-center">
          <input
            type="checkbox"
            checked={options.followSymlinks}
            onChange={(e) => setOptions({ ...options, followSymlinks: e.target.checked })}
            className="mr-2"
          />
          <span className="text-sm text-gray-700 dark:text-gray-300">Follow symbolic links</span>
        </label>
        
        <label className="flex items-center">
          <input
            type="checkbox"
            checked={options.showHidden}
            onChange={(e) => setOptions({ ...options, showHidden: e.target.checked })}
            className="mr-2"
          />
          <span className="text-sm text-gray-700 dark:text-gray-300">Show hidden files</span>
        </label>
        
        <label className="flex items-center">
          <input
            type="checkbox"
            checked={options.onlyFiles}
            onChange={(e) => setOptions({ ...options, onlyFiles: e.target.checked })}
            className="mr-2"
          />
          <span className="text-sm text-gray-700 dark:text-gray-300">Only files</span>
        </label>
        
        <label className="flex items-center">
          <input
            type="checkbox"
            checked={options.onlyDirectories}
            onChange={(e) => setOptions({ ...options, onlyDirectories: e.target.checked })}
            className="mr-2"
          />
          <span className="text-sm text-gray-700 dark:text-gray-300">Only directories</span>
        </label>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
          Max Depth
        </label>
        <input
          type="number"
          value={options.deep}
          onChange={(e) => setOptions({ ...options, deep: parseInt(e.target.value) })}
          min="1"
          max="100"
          className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
        />
      </div>

      <button
        onClick={handleScan}
        disabled={isScanning || !basePath || !patterns}
        className="w-full px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
      >
        {isScanning ? 'Scanning...' : 'Start Scan'}
      </button>
    </div>
  );
};