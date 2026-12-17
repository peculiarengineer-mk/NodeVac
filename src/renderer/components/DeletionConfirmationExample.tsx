import React, { useState } from 'react';
import DeletionConfirmDialog from './DeletionConfirmDialog';
import { useDeletionConfirmation } from '../hooks/useDeletionConfirmation';
import { DeletionAnalysisService } from '../services/deletionAnalysisService';
import {
  DeletionAction,
  DeletionPreferences,
  BackupStatus
} from './types/deletion';

/**
 * Example integration of the comprehensive deletion confirmation system
 * This shows how to integrate the new deletion dialog into your existing app
 */
const DeletionConfirmationExample: React.FC = () => {
  const [selectedPaths, setSelectedPaths] = useState<string[]>([]);
  const [mockPaths] = useState<string[]>([
    '/Users/example/project1/node_modules',
    '/Users/example/project2/node_modules',
    '/Users/example/project3/build',
    '/Users/example/project4/.git',
    '/Users/example/project5/dist'
  ]);

  // Configure deletion preferences
  const preferences: DeletionPreferences = {
    preferTrash: true,
    skipConfirmationForSmallItems: false,
    maxSizeWithoutConfirmation: 50 * 1024 * 1024, // 50 MB
    requireDoubleConfirmation: true,
    doubleConfirmationThreshold: 500 * 1024 * 1024, // 500 MB
    showPreview: true,
    groupByProject: true,
    warnAboutRecentFiles: true,
    recentFileThreshold: 7 // days
  };

  // Configure backup status
  const backupStatus: BackupStatus = {
    enabled: true,
    lastBackup: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000), // 2 days ago
    backupSize: 1024 * 1024 * 100, // 100 MB
    location: '~/NodeVac/Backups',
    retention: 7
  };

  // Handle the actual deletion
  const handleDeletion = async (paths: string[], action: DeletionAction) => {
    console.log('🗑️ Performing deletion:', {
      paths: paths.length,
      action: action.type,
      confirmed: action.confirmed,
      createBackup: action.createBackup,
      timestamp: action.timestamp
    });

    // Simulate deletion process
    await new Promise(resolve => setTimeout(resolve, 2000));

    // In a real implementation, you would:
    // 1. Move items to trash or delete permanently based on action.type
    // 2. Create backup if action.createBackup is true
    // 3. Update your application state
    // 4. Show success/error messages
    // 5. Update the file system view

    console.log('✅ Deletion completed successfully');
  };

  // Use the deletion confirmation hook
  const [confirmationState, confirmationActions] = useDeletionConfirmation(
    handleDeletion,
    preferences,
    backupStatus
  );

  const handleDeleteSelected = async () => {
    if (selectedPaths.length === 0) {
      alert('Please select some items to delete');
      return;
    }

    // Open the deletion confirmation dialog
    await confirmationActions.openDialog(selectedPaths);
  };

  const togglePathSelection = (path: string) => {
    setSelectedPaths(prev => 
      prev.includes(path)
        ? prev.filter(p => p !== path)
        : [...prev, path]
    );
  };

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">
        Deletion Confirmation System Demo
      </h1>

      {/* Mock File List */}
      <div className="bg-white border border-gray-200 rounded-lg mb-6">
        <div className="px-4 py-3 border-b border-gray-200">
          <h3 className="text-lg font-semibold text-gray-900">Select Items to Delete</h3>
          <p className="text-sm text-gray-600 mt-1">
            This demo shows the enhanced deletion confirmation system with safety checks, batch operations, and recovery options.
          </p>
        </div>
        
        <div className="p-4">
          <div className="space-y-2">
            {mockPaths.map((path, index) => (
              <label key={index} className="flex items-center p-3 hover:bg-gray-50 rounded-md cursor-pointer">
                <input
                  type="checkbox"
                  checked={selectedPaths.includes(path)}
                  onChange={() => togglePathSelection(path)}
                  className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                />
                <div className="ml-3 flex-1">
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-gray-900">{path.split('/').pop()}</span>
                    <span className="text-sm text-gray-500">{path}</span>
                  </div>
                  <div className="text-xs text-gray-500 mt-1">
                    {getPathDescription(path)}
                  </div>
                </div>
              </label>
            ))}
          </div>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex items-center justify-between mb-6">
        <div className="text-sm text-gray-600">
          {selectedPaths.length} of {mockPaths.length} items selected
        </div>
        
        <div className="flex space-x-3">
          <button
            onClick={() => setSelectedPaths([])}
            disabled={selectedPaths.length === 0}
            className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Clear Selection
          </button>
          
          <button
            onClick={() => setSelectedPaths([...mockPaths])}
            className="px-4 py-2 text-sm font-medium text-blue-700 bg-blue-100 border border-blue-300 rounded-md hover:bg-blue-200"
          >
            Select All
          </button>
          
          <button
            onClick={handleDeleteSelected}
            disabled={selectedPaths.length === 0 || confirmationState.isAnalyzing}
            className="px-4 py-2 text-sm font-medium text-white bg-red-600 border border-red-600 rounded-md hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {confirmationState.isAnalyzing ? 'Analyzing...' : `Delete Selected (${selectedPaths.length})`}
          </button>
        </div>
      </div>

      {/* Features Overview */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-6">
        <FeatureCard
          icon="🛡️"
          title="Safety First"
          description="Multiple safety checks prevent accidental deletion of critical files"
        />
        
        <FeatureCard
          icon="📊"
          title="Smart Analysis"
          description="Comprehensive preflight analysis with risk assessment and project context"
        />
        
        <FeatureCard
          icon="🔄"
          title="Recovery Options"
          description="Clear recovery paths with trash, backup, and time window information"
        />
        
        <FeatureCard
          icon="📝"
          title="Batch Operations"
          description="Group items by risk level or project for selective deletion"
        />
        
        <FeatureCard
          icon="⌨️"
          title="Keyboard Shortcuts"
          description="Full keyboard navigation with helpful shortcuts and tooltips"
        />
        
        <FeatureCard
          icon="💡"
          title="Clear Guidance"
          description="Action-oriented language with contextual help and reassuring messaging"
        />
      </div>

      {/* Status Display */}
      {confirmationState.error && (
        <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-md">
          <div className="flex items-center">
            <svg className="w-5 h-5 text-red-600 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <span className="text-red-800 font-medium">Error: {confirmationState.error}</span>
          </div>
        </div>
      )}

      {/* Deletion Confirmation Dialog */}
      {confirmationState.isDialogOpen && confirmationState.summary && (
        <DeletionConfirmDialog
          isOpen={confirmationState.isDialogOpen}
          summary={confirmationState.summary}
          preferences={confirmationState.preferences}
          onConfirm={confirmationActions.confirmDeletion}
          onCancel={confirmationActions.closeDialog}
          onPreferencesChange={confirmationActions.updatePreferences}
          enableBatchOperations={true}
        />
      )}
    </div>
  );
};

interface FeatureCardProps {
  icon: string;
  title: string;
  description: string;
}

const FeatureCard: React.FC<FeatureCardProps> = ({ icon, title, description }) => (
  <div className="bg-white p-4 border border-gray-200 rounded-lg">
    <div className="text-2xl mb-2">{icon}</div>
    <h4 className="font-semibold text-gray-900 mb-1">{title}</h4>
    <p className="text-sm text-gray-600">{description}</p>
  </div>
);

function getPathDescription(path: string): string {
  if (path.includes('node_modules')) {
    return 'Node.js dependencies - Safe to delete, can be restored with npm install';
  }
  if (path.includes('build') || path.includes('dist')) {
    return 'Build output - Safe to delete, can be regenerated';
  }
  if (path.includes('.git')) {
    return 'Version control - HIGH RISK, contains project history';
  }
  return 'Project file';
}

export default DeletionConfirmationExample;