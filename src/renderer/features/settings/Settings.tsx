import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Save, RotateCcw, ArrowLeft } from 'lucide-react';

interface SettingsState {
  theme: string;
  autoScan: boolean;
  excludePatterns: string[];
  confirmBeforeDelete: boolean;
  showHiddenFiles: boolean;
}

const DEFAULT_SETTINGS: SettingsState = {
  theme: 'system',
  autoScan: false,
  excludePatterns: ['*.test', '*.spec', 'dist', 'build'],
  confirmBeforeDelete: true,
  showHiddenFiles: false,
};

const loadSavedSettings = (): SettingsState => {
  try {
    const saved = localStorage.getItem('nodeVacSettings');
    if (saved) {
      const parsed = JSON.parse(saved);
      if (parsed && typeof parsed === 'object') {
        return {
          ...DEFAULT_SETTINGS,
          ...parsed,
          excludePatterns: Array.isArray(parsed.excludePatterns)
            ? parsed.excludePatterns
            : DEFAULT_SETTINGS.excludePatterns,
        };
      }
    }
  } catch (error) {
    console.error('Failed to load settings from localStorage:', error);
  }
  return DEFAULT_SETTINGS;
};

export const Settings: React.FC = () => {
  const navigate = useNavigate();
  const [settings, setSettings] = useState<SettingsState>(loadSavedSettings);
  const [excludePatternsText, setExcludePatternsText] = useState<string>(() =>
    loadSavedSettings().excludePatterns.join('\n')
  );

  const handleSave = () => {
    const cleanedPatterns = excludePatternsText
      .split('\n')
      .map((p) => p.trim())
      .filter(Boolean);
    const updatedSettings: SettingsState = {
      ...settings,
      excludePatterns: cleanedPatterns,
    };
    setSettings(updatedSettings);
    setExcludePatternsText(cleanedPatterns.join('\n'));
    localStorage.setItem('nodeVacSettings', JSON.stringify(updatedSettings));
    alert('Settings saved successfully!');
  };

  const handleReset = () => {
    setSettings(DEFAULT_SETTINGS);
    setExcludePatternsText(DEFAULT_SETTINGS.excludePatterns.join('\n'));
    localStorage.setItem('nodeVacSettings', JSON.stringify(DEFAULT_SETTINGS));
  };

  return (
    <div className="space-y-6">
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm p-6">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Settings</h2>
          <button
            type="button"
            onClick={() => navigate('/scanner')}
            className="px-3 py-2 text-sm bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors flex items-center gap-2"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Scanner
          </button>
        </div>
        
        <div className="space-y-6">
          {/* Theme */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Theme
            </label>
            <select
              value={settings.theme}
              onChange={(e) => setSettings({ ...settings, theme: e.target.value })}
              className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
            >
              <option value="system">System</option>
              <option value="light">Light</option>
              <option value="dark">Dark</option>
            </select>
          </div>

          {/* Auto Scan */}
          <div className="flex items-center justify-between">
            <div>
              <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                Auto-scan on startup
              </label>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                Automatically scan the last directory when the app starts
              </p>
            </div>
            <input
              type="checkbox"
              checked={settings.autoScan}
              onChange={(e) => setSettings({ ...settings, autoScan: e.target.checked })}
              className="w-5 h-5 text-blue-600 rounded focus:ring-blue-500"
            />
          </div>

          {/* Confirm Delete */}
          <div className="flex items-center justify-between">
            <div>
              <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                Confirm before delete
              </label>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                Show confirmation dialog before deleting folders
              </p>
            </div>
            <input
              type="checkbox"
              checked={settings.confirmBeforeDelete}
              onChange={(e) => setSettings({ ...settings, confirmBeforeDelete: e.target.checked })}
              className="w-5 h-5 text-blue-600 rounded focus:ring-blue-500"
            />
          </div>

          {/* Show Hidden Files */}
          <div className="flex items-center justify-between">
            <div>
              <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                Show hidden files
              </label>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                Include hidden directories in scan results
              </p>
            </div>
            <input
              type="checkbox"
              checked={settings.showHiddenFiles}
              onChange={(e) => setSettings({ ...settings, showHiddenFiles: e.target.checked })}
              className="w-5 h-5 text-blue-600 rounded focus:ring-blue-500"
            />
          </div>

          {/* Exclude Patterns */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Exclude Patterns
            </label>
            <textarea
              value={excludePatternsText}
              onChange={(e) => setExcludePatternsText(e.target.value)}
              rows={4}
              className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
              placeholder="Enter patterns to exclude (one per line)"
            />
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
              Folders matching these patterns will be excluded from scans
            </p>
          </div>
        </div>

        <div className="flex justify-end gap-3 mt-8 pt-6 border-t border-gray-200 dark:border-gray-700">
          <button
            onClick={handleReset}
            className="px-4 py-2 bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors flex items-center gap-2"
          >
            <RotateCcw className="w-4 h-4" />
            Reset to Defaults
          </button>
          <button
            onClick={handleSave}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors flex items-center gap-2"
          >
            <Save className="w-4 h-4" />
            Save Settings
          </button>
        </div>
      </div>
    </div>
  );
};