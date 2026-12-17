import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { formatBytes, formatDate } from '../utils/format';
import { useKeyboardShortcuts } from '../hooks/useKeyboardShortcuts';
import BatchDeletionManager from './BatchDeletionManager';
import DeletionHelpGuide, { HelpButton } from './DeletionHelpGuide';
import Tooltip from './Tooltip';
import {
  DeletionItem,
  DeletionSummary,
  DeletionAction,
  DeletionPreferences,
  RiskLevel,
  RiskAssessment,
  ProjectContext
} from './types/deletion';

interface DeletionConfirmDialogProps {
  isOpen: boolean;
  summary: DeletionSummary;
  preferences: DeletionPreferences;
  onConfirm: (action: DeletionAction) => void;
  onCancel: () => void;
  onPreferencesChange?: (preferences: DeletionPreferences) => void;
  enableBatchOperations?: boolean;
}

interface PreviewSection {
  id: string;
  title: string;
  items: DeletionItem[];
  expanded: boolean;
  badge?: { text: string; color: string };
}

const DeletionConfirmDialog: React.FC<DeletionConfirmDialogProps> = ({
  isOpen,
  summary,
  preferences,
  onConfirm,
  onCancel,
  onPreferencesChange,
  enableBatchOperations = false
}) => {
  const [actionType, setActionType] = useState<'trash' | 'permanent'>(
    preferences.preferTrash ? 'trash' : 'permanent'
  );
  const [confirmationChecked, setConfirmationChecked] = useState(false);
  const [doubleConfirmationChecked, setDoubleConfirmationChecked] = useState(false);
  const [createBackup, setCreateBackup] = useState(false);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [previewSections, setPreviewSections] = useState<PreviewSection[]>([]);
  const [riskAssessment, setRiskAssessment] = useState<RiskAssessment | null>(null);
  const [showHelpGuide, setShowHelpGuide] = useState(false);
  const [batchSelections, setBatchSelections] = useState<any[]>([]);
  const [useBatchMode, setUseBatchMode] = useState(false);

  // Calculate risk assessment
  useEffect(() => {
    if (!summary) return;

    const assessment = calculateRiskAssessment(summary, preferences);
    setRiskAssessment(assessment);
    
    // Initialize preview sections
    const sections: PreviewSection[] = [
      {
        id: 'high-risk',
        title: 'High Risk Items',
        items: summary.highRiskItems,
        expanded: summary.highRiskItems.length > 0,
        badge: { text: `${summary.highRiskItems.length}`, color: 'bg-red-100 text-red-800' }
      },
      {
        id: 'system',
        title: 'System Files',
        items: summary.systemFiles,
        expanded: false,
        badge: summary.systemFiles.length > 0 ? 
          { text: `${summary.systemFiles.length}`, color: 'bg-yellow-100 text-yellow-800' } : undefined
      },
      {
        id: 'large',
        title: 'Large Items (>1GB)',
        items: summary.largeItems,
        expanded: false,
        badge: summary.largeItems.length > 0 ? 
          { text: `${summary.largeItems.length}`, color: 'bg-orange-100 text-orange-800' } : undefined
      },
      {
        id: 'recent',
        title: 'Recently Modified',
        items: summary.recentlyModified,
        expanded: false,
        badge: summary.recentlyModified.length > 0 ? 
          { text: `${summary.recentlyModified.length}`, color: 'bg-blue-100 text-blue-800' } : undefined
      }
    ];

    setPreviewSections(sections);
  }, [summary, preferences]);

  // Keyboard shortcuts
  useKeyboardShortcuts([
    {
      key: 'Escape',
      action: () => {
        if (showHelpGuide) {
          setShowHelpGuide(false);
        } else {
          onCancel();
        }
      },
      description: 'Close dialog or help guide'
    },
    {
      key: 'Enter',
      action: () => {
        if (canProceed && !showHelpGuide) {
          handleConfirm();
        }
      },
      description: 'Confirm deletion when ready'
    },
    {
      key: 'F1',
      action: () => setShowHelpGuide(true),
      description: 'Open help guide'
    },
    {
      key: 'd',
      ctrlKey: true,
      action: () => setShowAdvanced(!showAdvanced),
      description: 'Toggle advanced view',
      preventDefault: true
    },
    {
      key: 'b',
      ctrlKey: true,
      action: () => {
        if (enableBatchOperations) {
          setUseBatchMode(!useBatchMode);
        }
      },
      description: 'Toggle batch mode',
      preventDefault: true
    }
  ], isOpen && !showHelpGuide);

  // Handle body overflow when dialog is open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    }

    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [isOpen]);

  const toggleSection = useCallback((sectionId: string) => {
    setPreviewSections(prev => prev.map(section => 
      section.id === sectionId 
        ? { ...section, expanded: !section.expanded }
        : section
    ));
  }, []);

  const canProceed = useMemo(() => {
    if (!riskAssessment) return false;
    if (!riskAssessment.canProceed) return false;
    
    if (actionType === 'permanent' && !confirmationChecked) return false;
    if (riskAssessment.requiresDoubleConfirmation && !doubleConfirmationChecked) return false;
    
    return true;
  }, [riskAssessment, actionType, confirmationChecked, doubleConfirmationChecked]);

  const handleBatchSelectionChange = useCallback((selections: any[]) => {
    setBatchSelections(selections);
  }, []);

  const handleBatchConfirm = useCallback((selectedBatches: any[], action: DeletionAction) => {
    // Convert batch selections back to regular confirmation
    onConfirm(action);
  }, [onConfirm]);

  const handleConfirm = useCallback(() => {
    if (!canProceed) return;

    const action: DeletionAction = {
      type: actionType,
      confirmed: true,
      skipSimilar: false,
      createBackup,
      timestamp: new Date()
    };

    if (useBatchMode) {
      handleBatchConfirm(batchSelections, action);
    } else {
      onConfirm(action);
    }
  }, [actionType, createBackup, canProceed, onConfirm, useBatchMode, batchSelections, handleBatchConfirm]);

  const handleActionTypeChange = useCallback((type: 'trash' | 'permanent') => {
    setActionType(type);
    if (type === 'trash') {
      setConfirmationChecked(true);
    } else {
      setConfirmationChecked(false);
    }
  }, []);

  const formatDeletionTime = useCallback((seconds: number): string => {
    if (seconds < 60) return `${seconds}s`;
    if (seconds < 3600) return `${Math.ceil(seconds / 60)}m`;
    return `${Math.ceil(seconds / 3600)}h`;
  }, []);

  const getRiskBadge = useCallback((level: RiskLevel) => {
    const badges = {
      low: { text: 'Low Risk', color: 'bg-green-100 text-green-800' },
      medium: { text: 'Medium Risk', color: 'bg-yellow-100 text-yellow-800' },
      high: { text: 'High Risk', color: 'bg-orange-100 text-orange-800' },
      critical: { text: 'Critical Risk', color: 'bg-red-100 text-red-800' }
    };
    return badges[level];
  }, []);

  if (!isOpen || !summary || !riskAssessment) return null;

  const isLargeDeletion = summary.totalSize > preferences.doubleConfirmationThreshold;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto">
      <div className="flex items-center justify-center min-h-screen px-4 pt-4 pb-20 text-center sm:block sm:p-0">
        {/* Backdrop */}
        <div 
          className="fixed inset-0 transition-opacity bg-gray-900 bg-opacity-50"
          onClick={onCancel}
        />

        {/* Dialog */}
        <div className="inline-block w-full max-w-4xl overflow-hidden text-left align-bottom transition-all transform bg-white rounded-lg shadow-xl sm:my-8 sm:align-middle">
          {/* Header */}
          <div className="px-6 pt-6 pb-4 border-b border-gray-200">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <div className="flex-shrink-0">
                  <svg className="w-8 h-8 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                  </svg>
                </div>
                <div>
                  <h3 className="text-xl font-semibold text-gray-900">
                    Delete {summary.items.length} {summary.items.length === 1 ? 'item' : 'items'} ({formatBytes(summary.totalSize)})?
                  </h3>
                  <p className="mt-1 text-sm text-gray-500">
                    {actionType === 'trash' 
                      ? 'You can recover from Trash for 30 days'
                      : 'This action cannot be undone'
                    }
                  </p>
                </div>
              </div>
              
              <div className="flex items-center space-x-3">
                {/* Batch Mode Toggle */}
                {enableBatchOperations && (
                  <Tooltip content="Toggle batch operations (Ctrl+B)">
                    <button
                      onClick={() => setUseBatchMode(!useBatchMode)}
                      className={`p-2 rounded-md transition-colors ${
                        useBatchMode 
                          ? 'bg-blue-100 text-blue-600 hover:bg-blue-200'
                          : 'text-gray-400 hover:text-gray-600 hover:bg-gray-100'
                      }`}
                    >
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                      </svg>
                    </button>
                  </Tooltip>
                )}

                {/* Help Button */}
                <HelpButton onClick={() => setShowHelpGuide(true)} />
                
                {/* Risk Badge */}
                <div className={`px-3 py-1 rounded-full text-sm font-medium ${getRiskBadge(riskAssessment.level).color}`}>
                  {getRiskBadge(riskAssessment.level).text}
                </div>
              </div>
            </div>
            
            {/* Batch Mode Indicator */}
            {useBatchMode && (
              <div className="mt-3 px-3 py-2 bg-blue-50 border border-blue-200 rounded-md">
                <div className="flex items-center space-x-2 text-sm text-blue-700">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                  <span><strong>Batch Mode:</strong> Review and selectively delete items by category</span>
                </div>
              </div>
            )}
          </div>

          <div className="px-6 py-4 max-h-96 overflow-y-auto">
            {/* Preflight Summary */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
              <div className="bg-gray-50 rounded-lg p-4">
                <div className="text-2xl font-bold text-gray-900">{summary.totalFiles + summary.totalDirectories}</div>
                <div className="text-sm text-gray-500">
                  {summary.totalFiles} files, {summary.totalDirectories} folders
                </div>
              </div>
              
              <div className="bg-gray-50 rounded-lg p-4">
                <div className="text-2xl font-bold text-gray-900">{formatBytes(summary.totalSize)}</div>
                <div className="text-sm text-gray-500">
                  Will be freed (~{formatDeletionTime(summary.estimatedTime)})
                </div>
              </div>
              
              <div className="bg-gray-50 rounded-lg p-4">
                <div className="text-2xl font-bold text-gray-900">{summary.projectContexts.length}</div>
                <div className="text-sm text-gray-500">
                  {summary.projectContexts.length === 1 ? 'Project' : 'Projects'} affected
                </div>
              </div>
            </div>

            {/* Project Contexts */}
            {summary.projectContexts.length > 0 && (
              <div className="mb-6">
                <h4 className="text-sm font-medium text-gray-900 mb-3">Affected Projects</h4>
                <div className="space-y-2">
                  {summary.projectContexts.map((project, index) => (
                    <ProjectContextCard key={index} project={project} />
                  ))}
                </div>
              </div>
            )}

            {/* Risk Factors */}
            {riskAssessment.factors.length > 0 && (
              <div className="mb-6">
                <h4 className="text-sm font-medium text-gray-900 mb-3">Risk Assessment</h4>
                <div className="space-y-2">
                  {riskAssessment.factors.map((factor, index) => (
                    <RiskFactorCard key={index} factor={factor} />
                  ))}
                </div>
              </div>
            )}

            {/* Batch Operations */}
            {useBatchMode && enableBatchOperations && (
              <BatchDeletionManager
                summary={summary}
                onSelectionChange={handleBatchSelectionChange}
                onBatchConfirm={handleBatchConfirm}
                showBatchControls={true}
              />
            )}

            {/* Item Preview Sections */}
            {!useBatchMode && (
              <div className="mb-6">
                <div className="flex items-center justify-between mb-3">
                  <h4 className="text-sm font-medium text-gray-900">Item Preview</h4>
                  <div className="flex items-center space-x-3">
                    <Tooltip content="Toggle advanced details (Ctrl+D)">
                      <button
                        onClick={() => setShowAdvanced(!showAdvanced)}
                        className="text-sm text-blue-600 hover:text-blue-800 font-medium"
                      >
                        {showAdvanced ? 'Show Less' : 'Show Details'}
                      </button>
                    </Tooltip>
                  </div>
                </div>
                
                {previewSections.map(section => (
                  section.items.length > 0 && (
                    <PreviewSection
                      key={section.id}
                      section={section}
                      showAdvanced={showAdvanced}
                      onToggle={toggleSection}
                    />
                  )
                ))}
              </div>
            )}

            {/* Recovery Options */}
            <div className="mb-6">
              <h4 className="text-sm font-medium text-gray-900 mb-3">Recovery Options</h4>
              <div className="bg-blue-50 rounded-lg p-4">
                <div className="flex items-start space-x-3">
                  <svg className="w-5 h-5 text-blue-600 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  <div className="text-sm text-blue-700">
                    <strong>Available recovery options:</strong>
                    <ul className="mt-2 space-y-1 list-disc list-inside">
                      {summary.recoveryOptions.map((option, index) => (
                        option.available && (
                          <li key={index}>{option.description}</li>
                        )
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Action Selection */}
          <div className="px-6 py-4 border-t border-gray-200">
            <div className="space-y-4">
              {/* Deletion Type */}
              <div>
                <label className="text-sm font-medium text-gray-900 mb-3 block">Deletion Method</label>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <button
                    onClick={() => handleActionTypeChange('trash')}
                    className={`relative rounded-lg border p-4 text-left focus:outline-none ${
                      actionType === 'trash'
                        ? 'border-blue-600 ring-2 ring-blue-600 bg-blue-50'
                        : 'border-gray-300 hover:border-gray-400'
                    }`}
                    disabled={!summary.canUseTrash}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center">
                        <div className={`rounded-full w-4 h-4 border-2 ${
                          actionType === 'trash' ? 'border-blue-600 bg-blue-600' : 'border-gray-300'
                        }`}>
                          {actionType === 'trash' && (
                            <div className="rounded-full w-2 h-2 bg-white m-auto mt-0.5"></div>
                          )}
                        </div>
                        <div className="ml-3">
                          <div className="text-sm font-medium text-gray-900">
                            Move to Trash
                            {!summary.canUseTrash && (
                              <span className="ml-2 text-xs text-gray-500">(Not available)</span>
                            )}
                          </div>
                          <div className="text-xs text-gray-500">Recoverable for 30 days</div>
                        </div>
                      </div>
                      <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7" />
                      </svg>
                    </div>
                  </button>

                  <button
                    onClick={() => handleActionTypeChange('permanent')}
                    className={`relative rounded-lg border p-4 text-left focus:outline-none ${
                      actionType === 'permanent'
                        ? 'border-red-600 ring-2 ring-red-600 bg-red-50'
                        : 'border-gray-300 hover:border-gray-400'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center">
                        <div className={`rounded-full w-4 h-4 border-2 ${
                          actionType === 'permanent' ? 'border-red-600 bg-red-600' : 'border-gray-300'
                        }`}>
                          {actionType === 'permanent' && (
                            <div className="rounded-full w-2 h-2 bg-white m-auto mt-0.5"></div>
                          )}
                        </div>
                        <div className="ml-3">
                          <div className="text-sm font-medium text-gray-900">Delete Permanently</div>
                          <div className="text-xs text-gray-500">Cannot be undone</div>
                        </div>
                      </div>
                      <svg className="w-5 h-5 text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                      </svg>
                    </div>
                  </button>
                </div>
              </div>

              {/* Safety Confirmations */}
              <div className="space-y-3">
                {actionType === 'permanent' && (
                  <label className="flex items-start space-x-3">
                    <input
                      type="checkbox"
                      checked={confirmationChecked}
                      onChange={(e) => setConfirmationChecked(e.target.checked)}
                      className="mt-1 rounded border-gray-300 text-red-600 focus:ring-red-500"
                    />
                    <span className="text-sm text-gray-700">
                      <strong>I understand this action cannot be undone.</strong> These items will be permanently deleted from my system.
                    </span>
                  </label>
                )}

                {riskAssessment.requiresDoubleConfirmation && (
                  <label className="flex items-start space-x-3">
                    <input
                      type="checkbox"
                      checked={doubleConfirmationChecked}
                      onChange={(e) => setDoubleConfirmationChecked(e.target.checked)}
                      className="mt-1 rounded border-gray-300 text-red-600 focus:ring-red-500"
                    />
                    <span className="text-sm text-gray-700">
                      <strong>I confirm deletion of {formatBytes(summary.totalSize)} of data.</strong> 
                      {isLargeDeletion && ' This is a large deletion that may take significant time.'}
                    </span>
                  </label>
                )}

                {summary.backupStatus.enabled && (
                  <label className="flex items-start space-x-3">
                    <input
                      type="checkbox"
                      checked={createBackup}
                      onChange={(e) => setCreateBackup(e.target.checked)}
                      className="mt-1 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                    />
                    <span className="text-sm text-gray-700">
                      Create backup before deletion (recommended for permanent deletions)
                    </span>
                  </label>
                )}
              </div>
            </div>
          </div>

          {/* Footer Actions */}
          <div className="px-6 py-4 bg-gray-50 border-t border-gray-200 sm:flex sm:flex-row-reverse sm:space-x-reverse sm:space-x-3">
            <button
              type="button"
              onClick={handleConfirm}
              disabled={!canProceed}
              className={`inline-flex justify-center w-full px-6 py-2 text-base font-medium rounded-md border sm:w-auto sm:text-sm ${
                canProceed
                  ? actionType === 'trash'
                    ? 'text-white bg-blue-600 border-blue-600 hover:bg-blue-700 focus:ring-2 focus:ring-blue-500'
                    : 'text-white bg-red-600 border-red-600 hover:bg-red-700 focus:ring-2 focus:ring-red-500'
                  : 'text-gray-400 bg-gray-100 border-gray-300 cursor-not-allowed'
              } focus:outline-none focus:ring-offset-2`}
            >
              {actionType === 'trash' 
                ? `Move ${summary.items.length} ${summary.items.length === 1 ? 'item' : 'items'} to Trash`
                : `Delete ${summary.items.length} ${summary.items.length === 1 ? 'item' : 'items'} Permanently`
              }
            </button>
            
            <button
              type="button"
              onClick={onCancel}
              className="inline-flex justify-center w-full px-6 py-2 mt-3 text-base font-medium text-gray-700 bg-white border border-gray-300 rounded-md shadow-sm hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 sm:mt-0 sm:w-auto sm:text-sm"
            >
              Cancel
            </button>
          </div>
        </div>
      </div>

      {/* Help Guide */}
      <DeletionHelpGuide
        isOpen={showHelpGuide}
        onClose={() => setShowHelpGuide(false)}
      />
    </div>
  );
};

// Helper Components
const ProjectContextCard: React.FC<{ project: ProjectContext }> = ({ project }) => (
  <div className="bg-gray-50 rounded-lg p-3">
    <div className="flex items-center justify-between">
      <div>
        <div className="font-medium text-sm text-gray-900">{project.name}</div>
        <div className="text-xs text-gray-500">
          {project.type} • {formatBytes(project.totalSize)} • {project.affectedItems.length} items
          {project.hasLockFile && ' • Has lock file'}
        </div>
      </div>
      <div className="text-xs text-gray-400">
        {formatDate(project.lastModified.getTime())}
      </div>
    </div>
  </div>
);

const RiskFactorCard: React.FC<{ factor: any }> = ({ factor }) => {
  const severityColors = {
    low: 'text-green-600 bg-green-50',
    medium: 'text-yellow-600 bg-yellow-50',
    high: 'text-orange-600 bg-orange-50',
    critical: 'text-red-600 bg-red-50'
  };

  return (
    <div className={`rounded-lg p-3 ${severityColors[factor.severity]}`}>
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <div className="font-medium text-sm">{factor.description}</div>
          <div className="text-xs mt-1 opacity-75">{factor.impact}</div>
          {factor.recommendation && (
            <div className="text-xs mt-2 font-medium">💡 {factor.recommendation}</div>
          )}
        </div>
        <div className={`text-xs px-2 py-1 rounded-full ${severityColors[factor.severity]} font-medium`}>
          {factor.severity.toUpperCase()}
        </div>
      </div>
    </div>
  );
};

const PreviewSection: React.FC<{
  section: PreviewSection;
  showAdvanced: boolean;
  onToggle: (id: string) => void;
}> = ({ section, showAdvanced, onToggle }) => {
  if (section.items.length === 0 && !showAdvanced) return null;

  return (
    <div className="border border-gray-200 rounded-lg mb-2">
      <button
        onClick={() => onToggle(section.id)}
        className="w-full px-4 py-3 text-left flex items-center justify-between hover:bg-gray-50 focus:outline-none focus:bg-gray-50"
      >
        <div className="flex items-center space-x-2">
          <span className="text-sm font-medium text-gray-900">{section.title}</span>
          {section.badge && (
            <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${section.badge.color}`}>
              {section.badge.text}
            </span>
          )}
        </div>
        <svg
          className={`w-5 h-5 text-gray-400 transform transition-transform ${
            section.expanded ? 'rotate-180' : ''
          }`}
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>
      
      {section.expanded && (
        <div className="px-4 pb-3 border-t border-gray-200">
          <div className="space-y-2 mt-3">
            {section.items.slice(0, showAdvanced ? undefined : 5).map((item, index) => (
              <PreviewItem key={index} item={item} />
            ))}
            {!showAdvanced && section.items.length > 5 && (
              <div className="text-xs text-gray-500 text-center py-2">
                ... and {section.items.length - 5} more items
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

const PreviewItem: React.FC<{ item: DeletionItem }> = ({ item }) => (
  <div className="flex items-center justify-between py-2 px-3 bg-gray-50 rounded">
    <div className="flex items-center space-x-3">
      <div className="flex-shrink-0">
        {item.type === 'directory' ? (
          <svg className="w-4 h-4 text-blue-500" fill="currentColor" viewBox="0 0 20 20">
            <path d="M2 6a2 2 0 012-2h5l2 2h5a2 2 0 012 2v6a2 2 0 01-2 2H4a2 2 0 01-2-2V6z" />
          </svg>
        ) : (
          <svg className="w-4 h-4 text-gray-400" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M4 4a2 2 0 012-2h4.586A2 2 0 0112 2.586L15.414 6A2 2 0 0116 7.414V16a2 2 0 01-2 2H6a2 2 0 01-2-2V4zm2 6a1 1 0 011-1h6a1 1 0 110 2H7a1 1 0 01-1-1zm1 3a1 1 0 100 2h6a1 1 0 100-2H7z" clipRule="evenodd" />
          </svg>
        )}
      </div>
      <div className="min-w-0 flex-1">
        <div className="text-sm font-medium text-gray-900 truncate">{item.name}</div>
        <div className="text-xs text-gray-500 truncate">{item.parent}</div>
      </div>
    </div>
    <div className="flex items-center space-x-2 text-xs text-gray-500">
      <span>{formatBytes(item.size)}</span>
      {item.isHighRisk && (
        <span className="px-1.5 py-0.5 bg-red-100 text-red-800 rounded-full font-medium">
          HIGH RISK
        </span>
      )}
    </div>
  </div>
);

// Risk assessment calculation
function calculateRiskAssessment(
  summary: DeletionSummary,
  preferences: DeletionPreferences
): RiskAssessment {
  const factors: any[] = [];
  let score = 0;
  let canProceed = true;
  let requiresConfirmation = false;
  let requiresDoubleConfirmation = false;
  const blockedReasons: string[] = [];

  // Size factor
  if (summary.totalSize > preferences.doubleConfirmationThreshold) {
    factors.push({
      type: 'size',
      severity: 'high',
      description: `Large deletion of ${formatBytes(summary.totalSize)}`,
      impact: 'May take significant time and disk space to recover',
      recommendation: 'Consider creating a backup before proceeding'
    });
    score += 30;
    requiresDoubleConfirmation = true;
  } else if (summary.totalSize > preferences.maxSizeWithoutConfirmation) {
    factors.push({
      type: 'size',
      severity: 'medium',
      description: `Moderate size deletion of ${formatBytes(summary.totalSize)}`,
      impact: 'Will free significant disk space'
    });
    score += 15;
    requiresConfirmation = true;
  }

  // System files factor
  if (summary.systemFiles.length > 0) {
    factors.push({
      type: 'system',
      severity: 'high',
      description: `${summary.systemFiles.length} system files included`,
      impact: 'May affect system stability or application functionality',
      recommendation: 'Review system files carefully before proceeding'
    });
    score += 25;
    requiresConfirmation = true;
  }

  // Protected items factor
  if (summary.protectedItems.length > 0) {
    factors.push({
      type: 'protected',
      severity: 'critical',
      description: `${summary.protectedItems.length} protected items cannot be deleted`,
      impact: 'These items will be skipped during deletion'
    });
    // Don't block entirely, just warn
    score += 10;
  }

  // Recently modified files
  if (summary.recentlyModified.length > 0) {
    factors.push({
      type: 'recent',
      severity: 'medium',
      description: `${summary.recentlyModified.length} recently modified items`,
      impact: 'Recent changes may be lost',
      recommendation: 'Ensure you have backups of recent work'
    });
    score += 15;
    requiresConfirmation = true;
  }

  // High-risk items
  if (summary.highRiskItems.length > 0) {
    const severity = summary.highRiskItems.length > 10 ? 'high' : 'medium';
    factors.push({
      type: 'custom',
      severity,
      description: `${summary.highRiskItems.length} high-risk items detected`,
      impact: 'May contain important project files or dependencies',
      recommendation: 'Review high-risk items in the preview below'
    });
    score += severity === 'high' ? 20 : 10;
    requiresConfirmation = true;
  }

  // Determine overall risk level
  let level: RiskLevel;
  if (score >= 60) level = 'critical';
  else if (score >= 40) level = 'high';
  else if (score >= 20) level = 'medium';
  else level = 'low';

  return {
    level,
    score,
    factors,
    canProceed,
    requiresConfirmation,
    requiresDoubleConfirmation,
    blockedReasons: blockedReasons.length > 0 ? blockedReasons : undefined
  };
}

export default DeletionConfirmDialog;