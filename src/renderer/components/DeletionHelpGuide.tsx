import React, { useState } from 'react';
import Modal from './Modal';
import Tooltip from './Tooltip';
import { formatShortcut, getCommonShortcuts } from '../hooks/useKeyboardShortcuts';

interface DeletionHelpGuideProps {
  isOpen: boolean;
  onClose: () => void;
}

const DeletionHelpGuide: React.FC<DeletionHelpGuideProps> = ({ isOpen, onClose }) => {
  const [activeSection, setActiveSection] = useState<'overview' | 'safety' | 'recovery' | 'shortcuts'>('overview');
  
  const shortcuts = getCommonShortcuts();

  const sections = [
    { id: 'overview', title: 'Overview', icon: '📋' },
    { id: 'safety', title: 'Safety Features', icon: '🛡️' },
    { id: 'recovery', title: 'Recovery Options', icon: '💾' },
    { id: 'shortcuts', title: 'Keyboard Shortcuts', icon: '⌨️' }
  ] as const;

  return (
    <Modal isOpen={isOpen} onClose={onClose} className="max-w-4xl">
      <div className="flex h-[600px]">
        {/* Sidebar Navigation */}
        <div className="w-48 bg-gray-50 border-r border-gray-200 p-4">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Help Topics</h3>
          <nav className="space-y-2">
            {sections.map((section) => (
              <button
                key={section.id}
                onClick={() => setActiveSection(section.id)}
                className={`w-full text-left px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                  activeSection === section.id
                    ? 'bg-blue-100 text-blue-700 border border-blue-200'
                    : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
                }`}
              >
                <span className="mr-2">{section.icon}</span>
                {section.title}
              </button>
            ))}
          </nav>
        </div>

        {/* Content Area */}
        <div className="flex-1 p-6 overflow-y-auto">
          {activeSection === 'overview' && <OverviewSection />}
          {activeSection === 'safety' && <SafetySection />}
          {activeSection === 'recovery' && <RecoverySection />}
          {activeSection === 'shortcuts' && <ShortcutsSection shortcuts={shortcuts} />}
        </div>
      </div>

      {/* Close Button */}
      <div className="absolute top-4 right-4">
        <button
          onClick={onClose}
          className="text-gray-400 hover:text-gray-600 transition-colors"
        >
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>
    </Modal>
  );
};

const OverviewSection: React.FC = () => (
  <div className="space-y-6">
    <div>
      <h2 className="text-2xl font-bold text-gray-900 mb-4">Deletion Confirmation System</h2>
      <p className="text-gray-600 leading-relaxed">
        NodeVac's deletion confirmation system provides comprehensive safety checks and clear information 
        about what will be deleted before any action is taken. Our goal is to make deletions safe, 
        predictable, and recoverable.
      </p>
    </div>

    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
      <div className="bg-blue-50 rounded-lg p-4">
        <h3 className="font-semibold text-blue-900 mb-2">🔍 Smart Analysis</h3>
        <p className="text-blue-800 text-sm">
          Every deletion is analyzed for risk factors, project context, and recovery options 
          before presenting you with clear, actionable information.
        </p>
      </div>

      <div className="bg-green-50 rounded-lg p-4">
        <h3 className="font-semibold text-green-900 mb-2">🛡️ Multiple Safety Nets</h3>
        <p className="text-green-800 text-sm">
          Protected paths, confirmation checkboxes, and double-confirmation for large deletions 
          ensure you never accidentally delete important files.
        </p>
      </div>

      <div className="bg-yellow-50 rounded-lg p-4">
        <h3 className="font-semibold text-yellow-900 mb-2">💾 Recovery Options</h3>
        <p className="text-yellow-800 text-sm">
          Choose between trash (30-day recovery) and permanent deletion, with backup options 
          available for critical operations.
        </p>
      </div>

      <div className="bg-purple-50 rounded-lg p-4">
        <h3 className="font-semibent text-purple-900 mb-2">📊 Clear Information</h3>
        <p className="text-purple-800 text-sm">
          See exactly what will be deleted, how much space will be freed, and which projects 
          will be affected before making your decision.
        </p>
      </div>
    </div>

    <div>
      <h3 className="text-lg font-semibold text-gray-900 mb-3">Key Terms</h3>
      <dl className="space-y-3">
        <div className="flex flex-col sm:flex-row">
          <dt className="font-medium text-gray-900 sm:w-32 flex-shrink-0">Move to Trash:</dt>
          <dd className="text-gray-600 sm:ml-4">
            Items are moved to your system's trash/recycle bin and can be recovered for 30 days.
          </dd>
        </div>
        <div className="flex flex-col sm:flex-row">
          <dt className="font-medium text-gray-900 sm:w-32 flex-shrink-0">Delete Permanently:</dt>
          <dd className="text-gray-600 sm:ml-4">
            Items are immediately and permanently removed from your system. This cannot be undone.
          </dd>
        </div>
        <div className="flex flex-col sm:flex-row">
          <dt className="font-medium text-gray-900 sm:w-32 flex-shrink-0">High Risk Items:</dt>
          <dd className="text-gray-600 sm:ml-4">
            Files or directories outside node_modules, recently modified, or containing important project files.
          </dd>
        </div>
        <div className="flex flex-col sm:flex-row">
          <dt className="font-medium text-gray-900 sm:w-32 flex-shrink-0">System Files:</dt>
          <dd className="text-gray-600 sm:ml-4">
            Files in system directories or with system-level permissions that may affect your computer's operation.
          </dd>
        </div>
      </dl>
    </div>
  </div>
);

const SafetySection: React.FC = () => (
  <div className="space-y-6">
    <div>
      <h2 className="text-2xl font-bold text-gray-900 mb-4">Safety Features</h2>
      <p className="text-gray-600 leading-relaxed">
        NodeVac implements multiple layers of protection to prevent accidental deletion of important files.
      </p>
    </div>

    <div className="space-y-4">
      <div className="border-l-4 border-red-400 bg-red-50 p-4">
        <h3 className="font-semibold text-red-800 mb-2">🚫 Protected Paths</h3>
        <p className="text-red-700 text-sm mb-2">
          These paths are automatically blocked from deletion:
        </p>
        <ul className="text-red-700 text-sm space-y-1 list-disc list-inside">
          <li>System directories (/System, /Library, /usr, /bin, /sbin, /etc)</li>
          <li>User home directory</li>
          <li>Current working directory</li>
          <li>Applications folder</li>
        </ul>
      </div>

      <div className="border-l-4 border-yellow-400 bg-yellow-50 p-4">
        <h3 className="font-semibold text-yellow-800 mb-2">⚠️ High Risk Detection</h3>
        <p className="text-yellow-700 text-sm mb-2">
          Items flagged as high risk require additional confirmation:
        </p>
        <ul className="text-yellow-700 text-sm space-y-1 list-disc list-inside">
          <li>Files outside node_modules directories</li>
          <li>Recently modified files (within 7 days)</li>
          <li>Large files or directories (>1GB)</li>
          <li>Project configuration files (package.json, .env, etc.)</li>
          <li>Version control directories (.git)</li>
        </ul>
      </div>

      <div className="border-l-4 border-blue-400 bg-blue-50 p-4">
        <h3 className="font-semibold text-blue-800 mb-2">🔐 Confirmation Requirements</h3>
        <div className="space-y-2">
          <div className="text-blue-700 text-sm">
            <strong>Permanent Deletion:</strong> Requires "I understand this cannot be undone" confirmation
          </div>
          <div className="text-blue-700 text-sm">
            <strong>Large Deletions (>1GB):</strong> Requires double confirmation with size acknowledgment
          </div>
          <div className="text-blue-700 text-sm">
            <strong>High Risk Items:</strong> Must be explicitly reviewed in the preview section
          </div>
        </div>
      </div>
    </div>

    <div>
      <h3 className="text-lg font-semibold text-gray-900 mb-3">Risk Assessment Process</h3>
      <div className="bg-gray-50 rounded-lg p-4">
        <div className="flex items-start space-x-3">
          <div className="flex-shrink-0 w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
            <span className="text-blue-600 font-medium text-sm">1</span>
          </div>
          <div>
            <h4 className="font-medium text-gray-900">Path Analysis</h4>
            <p className="text-gray-600 text-sm">Each selected path is checked against protected directories and critical file patterns.</p>
          </div>
        </div>

        <div className="flex items-start space-x-3 mt-4">
          <div className="flex-shrink-0 w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
            <span className="text-blue-600 font-medium text-sm">2</span>
          </div>
          <div>
            <h4 className="font-medium text-gray-900">Content Scanning</h4>
            <p className="text-gray-600 text-sm">Directory contents are analyzed for important files, recent modifications, and size calculations.</p>
          </div>
        </div>

        <div className="flex items-start space-x-3 mt-4">
          <div className="flex-shrink-0 w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
            <span className="text-blue-600 font-medium text-sm">3</span>
          </div>
          <div>
            <h4 className="font-medium text-gray-900">Risk Scoring</h4>
            <p className="text-gray-600 text-sm">A risk score is calculated based on multiple factors to determine required confirmation level.</p>
          </div>
        </div>

        <div className="flex items-start space-x-3 mt-4">
          <div className="flex-shrink-0 w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
            <span className="text-blue-600 font-medium text-sm">4</span>
          </div>
          <div>
            <h4 className="font-medium text-gray-900">Recommendation</h4>
            <p className="text-gray-600 text-sm">Based on the analysis, appropriate safety measures and user confirmations are required.</p>
          </div>
        </div>
      </div>
    </div>
  </div>
);

const RecoverySection: React.FC = () => (
  <div className="space-y-6">
    <div>
      <h2 className="text-2xl font-bold text-gray-900 mb-4">Recovery Options</h2>
      <p className="text-gray-600 leading-relaxed">
        NodeVac provides multiple ways to recover deleted files, depending on the deletion method chosen.
      </p>
    </div>

    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
      <div className="bg-green-50 border border-green-200 rounded-lg p-4">
        <h3 className="font-semibold text-green-800 mb-3 flex items-center">
          <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7" />
          </svg>
          Trash Recovery
        </h3>
        <div className="space-y-2 text-green-700 text-sm">
          <p><strong>Available:</strong> 30 days from deletion</p>
          <p><strong>Location:</strong> System Trash/Recycle Bin</p>
          <p><strong>Method:</strong></p>
          <ol className="list-decimal list-inside ml-4 space-y-1">
            <li>Open Trash/Recycle Bin</li>
            <li>Select items to restore</li>
            <li>Click "Restore" or drag to original location</li>
          </ol>
        </div>
      </div>

      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
        <h3 className="font-semibold text-blue-800 mb-3 flex items-center">
          <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-3" />
          </svg>
          Backup Recovery
        </h3>
        <div className="space-y-2 text-blue-700 text-sm">
          <p><strong>Available:</strong> 7 days (when enabled)</p>
          <p><strong>Location:</strong> ~/NodeVac/Backups</p>
          <p><strong>Method:</strong></p>
          <ol className="list-decimal list-inside ml-4 space-y-1">
            <li>Open NodeVac settings</li>
            <li>Navigate to Recovery section</li>
            <li>Select backup to restore from</li>
            <li>Choose files and restoration location</li>
          </ol>
        </div>
      </div>
    </div>

    <div>
      <h3 className="text-lg font-semibold text-gray-900 mb-3">Recovery Best Practices</h3>
      <div className="bg-gray-50 rounded-lg p-4">
        <div className="space-y-3">
          <div className="flex items-start space-x-3">
            <div className="flex-shrink-0 w-6 h-6 bg-green-100 rounded-full flex items-center justify-center mt-0.5">
              <svg className="w-4 h-4 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <div>
              <h4 className="font-medium text-gray-900">Act Quickly</h4>
              <p className="text-gray-600 text-sm">The sooner you attempt recovery, the better your chances of success.</p>
            </div>
          </div>

          <div className="flex items-start space-x-3">
            <div className="flex-shrink-0 w-6 h-6 bg-yellow-100 rounded-full flex items-center justify-center mt-0.5">
              <svg className="w-4 h-4 text-yellow-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
            </div>
            <div>
              <h4 className="font-medium text-gray-900">Avoid Writing to Disk</h4>
              <p className="text-gray-600 text-sm">For permanent deletions, minimize disk activity to improve recovery chances.</p>
            </div>
          </div>

          <div className="flex items-start space-x-3">
            <div className="flex-shrink-0 w-6 h-6 bg-blue-100 rounded-full flex items-center justify-center mt-0.5">
              <svg className="w-4 h-4 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <div>
              <h4 className="font-medium text-gray-900">Use Professional Tools</h4>
              <p className="text-gray-600 text-sm">For critical permanent deletions, consider professional data recovery services.</p>
            </div>
          </div>
        </div>
      </div>
    </div>

    <div className="bg-red-50 border border-red-200 rounded-lg p-4">
      <h3 className="font-semibold text-red-800 mb-2 flex items-center">
        <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
        </svg>
        Important Limitations
      </h3>
      <ul className="text-red-700 text-sm space-y-1 list-disc list-inside">
        <li>Permanent deletions cannot be guaranteed to be recoverable</li>
        <li>System files and protected directories cannot be moved to trash</li>
        <li>Trash recovery depends on your system's trash retention settings</li>
        <li>Backup recovery requires the backup feature to be enabled beforehand</li>
      </ul>
    </div>
  </div>
);

const ShortcutsSection: React.FC<{ shortcuts: any }> = ({ shortcuts }) => (
  <div className="space-y-6">
    <div>
      <h2 className="text-2xl font-bold text-gray-900 mb-4">Keyboard Shortcuts</h2>
      <p className="text-gray-600 leading-relaxed">
        Use these keyboard shortcuts to navigate and control the deletion confirmation dialog efficiently.
      </p>
    </div>

    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
      <div>
        <h3 className="text-lg font-semibold text-gray-900 mb-3">Dialog Control</h3>
        <div className="space-y-2">
          <ShortcutItem
            shortcut={formatShortcut({ key: 'Escape', action: () => {} })}
            description="Close dialog"
          />
          <ShortcutItem
            shortcut={formatShortcut({ key: 'Enter', action: () => {} })}
            description="Confirm deletion (when enabled)"
          />
          <ShortcutItem
            shortcut={formatShortcut({ key: 'Tab', action: () => {} })}
            description="Navigate between elements"
          />
          <ShortcutItem
            shortcut={formatShortcut({ key: 'Tab', shiftKey: true, action: () => {} })}
            description="Navigate backwards"
          />
        </div>
      </div>

      <div>
        <h3 className="text-lg font-semibold text-gray-900 mb-3">Preview Control</h3>
        <div className="space-y-2">
          <ShortcutItem
            shortcut={formatShortcut({ key: 'Space', action: () => {} })}
            description="Toggle section expansion"
          />
          <ShortcutItem
            shortcut={formatShortcut({ key: 'ArrowUp', action: () => {} })}
            description="Previous section"
          />
          <ShortcutItem
            shortcut={formatShortcut({ key: 'ArrowDown', action: () => {} })}
            description="Next section"
          />
          <ShortcutItem
            shortcut="⌘+D / Ctrl+D"
            description="Toggle advanced view"
          />
        </div>
      </div>
    </div>

    <div className="bg-blue-50 rounded-lg p-4">
      <h3 className="font-semibold text-blue-800 mb-2">💡 Pro Tips</h3>
      <ul className="text-blue-700 text-sm space-y-1 list-disc list-inside">
        <li>Hold <kbd className="px-1 py-0.5 bg-blue-200 rounded text-xs">Shift</kbd> while clicking sections to expand/collapse all</li>
        <li>Use <kbd className="px-1 py-0.5 bg-blue-200 rounded text-xs">F1</kbd> to open this help guide from anywhere in NodeVac</li>
        <li>Press <kbd className="px-1 py-0.5 bg-blue-200 rounded text-xs">Esc</kbd> twice quickly to force-close any dialog</li>
        <li>Most shortcuts work even when the dialog is loading or processing</li>
      </ul>
    </div>
  </div>
);

const ShortcutItem: React.FC<{ shortcut: string; description: string }> = ({ shortcut, description }) => (
  <div className="flex items-center justify-between py-1">
    <span className="text-sm text-gray-600">{description}</span>
    <kbd className="px-2 py-1 bg-gray-100 border border-gray-300 rounded text-xs font-mono text-gray-800">
      {shortcut}
    </kbd>
  </div>
);

export default DeletionHelpGuide;

// Export the help button component for use in the main dialog
export const HelpButton: React.FC<{ onClick: () => void }> = ({ onClick }) => (
  <Tooltip content="Open help guide (F1)">
    <button
      onClick={onClick}
      className="text-gray-400 hover:text-gray-600 transition-colors p-1 rounded-full hover:bg-gray-100"
    >
      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
      </svg>
    </button>
  </Tooltip>
);