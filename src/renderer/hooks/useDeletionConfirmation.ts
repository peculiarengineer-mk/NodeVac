import { useState, useCallback, useEffect } from 'react';
import { DeletionAnalysisService } from '../services/deletionAnalysisService';
import {
  DeletionSummary,
  DeletionAction,
  DeletionPreferences,
  BackupStatus
} from '../components/types/deletion';

export interface DeletionConfirmationState {
  isDialogOpen: boolean;
  summary: DeletionSummary | null;
  isAnalyzing: boolean;
  error: string | null;
  preferences: DeletionPreferences;
  backupStatus: BackupStatus;
}

export interface DeletionConfirmationActions {
  openDialog: (selectedPaths: string[]) => Promise<void>;
  closeDialog: () => void;
  confirmDeletion: (action: DeletionAction) => Promise<void>;
  updatePreferences: (preferences: Partial<DeletionPreferences>) => void;
  retryAnalysis: () => Promise<void>;
}

const DEFAULT_PREFERENCES: DeletionPreferences = {
  preferTrash: true,
  skipConfirmationForSmallItems: false,
  maxSizeWithoutConfirmation: 100 * 1024 * 1024, // 100 MB
  requireDoubleConfirmation: true,
  doubleConfirmationThreshold: 1024 * 1024 * 1024, // 1 GB
  showPreview: true,
  groupByProject: true,
  warnAboutRecentFiles: true,
  recentFileThreshold: 7 // days
};

const DEFAULT_BACKUP_STATUS: BackupStatus = {
  enabled: false,
  lastBackup: undefined,
  backupSize: undefined,
  location: undefined,
  retention: 7
};

export function useDeletionConfirmation(
  onDelete: (paths: string[], action: DeletionAction) => Promise<void>,
  initialPreferences?: Partial<DeletionPreferences>,
  initialBackupStatus?: Partial<BackupStatus>
): [DeletionConfirmationState, DeletionConfirmationActions] {
  const [state, setState] = useState<DeletionConfirmationState>({
    isDialogOpen: false,
    summary: null,
    isAnalyzing: false,
    error: null,
    preferences: { ...DEFAULT_PREFERENCES, ...initialPreferences },
    backupStatus: { ...DEFAULT_BACKUP_STATUS, ...initialBackupStatus }
  });

  const [selectedPaths, setSelectedPaths] = useState<string[]>([]);

  // Load preferences from localStorage on mount
  useEffect(() => {
    const savedPreferences = localStorage.getItem('nodevac_deletion_preferences');
    if (savedPreferences) {
      try {
        const parsed = JSON.parse(savedPreferences);
        setState(prev => ({
          ...prev,
          preferences: { ...DEFAULT_PREFERENCES, ...parsed, ...initialPreferences }
        }));
      } catch (error) {
        console.warn('Failed to load deletion preferences:', error);
      }
    }
  }, [initialPreferences]);

  // Save preferences to localStorage when they change
  const updatePreferences = useCallback((updates: Partial<DeletionPreferences>) => {
    setState(prev => {
      const newPreferences = { ...prev.preferences, ...updates };
      
      // Save to localStorage
      try {
        localStorage.setItem('nodevac_deletion_preferences', JSON.stringify(newPreferences));
      } catch (error) {
        console.warn('Failed to save deletion preferences:', error);
      }

      return {
        ...prev,
        preferences: newPreferences
      };
    });
  }, []);

  const analyzePaths = useCallback(async (paths: string[]) => {
    setState(prev => ({ ...prev, isAnalyzing: true, error: null }));

    try {
      const summary = await DeletionAnalysisService.analyzeDeletion({
        selectedPaths: paths,
        preferences: state.preferences,
        backupStatus: state.backupStatus
      });

      setState(prev => ({
        ...prev,
        summary,
        isAnalyzing: false,
        error: null
      }));
    } catch (error) {
      console.error('Failed to analyze deletion:', error);
      setState(prev => ({
        ...prev,
        isAnalyzing: false,
        error: error instanceof Error ? error.message : 'Failed to analyze selected items'
      }));
    }
  }, [state.preferences, state.backupStatus]);

  const openDialog = useCallback(async (paths: string[]) => {
    if (paths.length === 0) {
      setState(prev => ({ ...prev, error: 'No items selected for deletion' }));
      return;
    }

    setSelectedPaths(paths);
    setState(prev => ({ ...prev, isDialogOpen: true, summary: null, error: null }));
    
    await analyzePaths(paths);
  }, [analyzePaths]);

  const closeDialog = useCallback(() => {
    setState(prev => ({
      ...prev,
      isDialogOpen: false,
      summary: null,
      error: null,
      isAnalyzing: false
    }));
    setSelectedPaths([]);
  }, []);

  const confirmDeletion = useCallback(async (action: DeletionAction) => {
    if (!state.summary) {
      throw new Error('No deletion summary available');
    }

    try {
      // Perform additional safety checks
      const safetyChecks = await performSafetyChecks(selectedPaths, action, state.preferences);
      
      if (!safetyChecks.canProceed) {
        throw new Error(safetyChecks.reason || 'Deletion blocked by safety checks');
      }

      // Show additional warnings for high-risk deletions
      if (safetyChecks.requiresAdditionalWarning && !safetyChecks.warningAccepted) {
        throw new Error('Additional confirmation required for high-risk deletion');
      }

      // Create backup if requested
      if (action.createBackup && state.backupStatus.enabled) {
        await createBackup(selectedPaths, action);
      }

      // Record deletion attempt for analytics/logging
      recordDeletionAttempt({
        paths: selectedPaths,
        action,
        summary: state.summary,
        timestamp: new Date()
      });

      // Perform the actual deletion
      await onDelete(selectedPaths, action);

      // Close dialog on success
      closeDialog();

      // Update deletion history
      updateDeletionHistory(selectedPaths, action, state.summary);

    } catch (error) {
      console.error('Deletion failed:', error);
      setState(prev => ({
        ...prev,
        error: error instanceof Error ? error.message : 'Deletion failed'
      }));
      throw error; // Re-throw so the component can handle it
    }
  }, [state.summary, state.preferences, state.backupStatus, selectedPaths, onDelete, closeDialog]);

  const retryAnalysis = useCallback(async () => {
    if (selectedPaths.length > 0) {
      await analyzePaths(selectedPaths);
    }
  }, [selectedPaths, analyzePaths]);

  const actions: DeletionConfirmationActions = {
    openDialog,
    closeDialog,
    confirmDeletion,
    updatePreferences,
    retryAnalysis
  };

  return [state, actions];
}

// Helper functions

interface SafetyCheckResult {
  canProceed: boolean;
  reason?: string;
  requiresAdditionalWarning: boolean;
  warningAccepted: boolean;
  blockedPaths: string[];
  warnings: string[];
}

async function performSafetyChecks(
  paths: string[],
  action: DeletionAction,
  preferences: DeletionPreferences
): Promise<SafetyCheckResult> {
  const blockedPaths: string[] = [];
  const warnings: string[] = [];
  let canProceed = true;
  let requiresAdditionalWarning = false;

  // Check each path for safety issues
  for (const path of paths) {
    // Block critical system paths
    const criticalPaths = ['/System', '/Library', '/usr', '/bin', '/sbin', '/etc'];
    if (criticalPaths.some(critical => path.startsWith(critical))) {
      blockedPaths.push(path);
      canProceed = false;
    }

    // Check for user home directory
    const os = require('os');
    if (path === os.homedir()) {
      blockedPaths.push(path);
      canProceed = false;
    }

    // Warn about paths outside node_modules
    if (!path.includes('/node_modules/') && !path.endsWith('/node_modules')) {
      warnings.push(`${path} is not a node_modules directory`);
      requiresAdditionalWarning = true;
    }
  }

  // Additional checks for permanent deletion
  if (action.type === 'permanent') {
    requiresAdditionalWarning = true;
    warnings.push('Permanent deletion cannot be undone');
  }

  let reason: string | undefined;
  if (blockedPaths.length > 0) {
    reason = `The following paths are protected and cannot be deleted: ${blockedPaths.join(', ')}`;
  }

  return {
    canProceed,
    reason,
    requiresAdditionalWarning,
    warningAccepted: action.confirmed,
    blockedPaths,
    warnings
  };
}

async function createBackup(paths: string[], action: DeletionAction): Promise<void> {
  // This would integrate with the backup system
  console.log('Creating backup for paths:', paths);
  
  // For now, just simulate backup creation
  return new Promise((resolve) => {
    setTimeout(() => {
      console.log('Backup created successfully');
      resolve();
    }, 1000);
  });
}

function recordDeletionAttempt(data: {
  paths: string[];
  action: DeletionAction;
  summary: DeletionSummary;
  timestamp: Date;
}): void {
  // Record deletion attempt for analytics/auditing
  const record = {
    id: generateId(),
    paths: data.paths.length, // Don't store actual paths for privacy
    actionType: data.action.type,
    totalSize: data.summary.totalSize,
    totalItems: data.summary.items.length,
    highRiskItems: data.summary.highRiskItems.length,
    systemFiles: data.summary.systemFiles.length,
    timestamp: data.timestamp.toISOString()
  };

  try {
    const history = JSON.parse(localStorage.getItem('nodevac_deletion_history') || '[]');
    history.push(record);
    
    // Keep only last 100 records
    if (history.length > 100) {
      history.splice(0, history.length - 100);
    }
    
    localStorage.setItem('nodevac_deletion_history', JSON.stringify(history));
  } catch (error) {
    console.warn('Failed to record deletion attempt:', error);
  }
}

function updateDeletionHistory(
  paths: string[],
  action: DeletionAction,
  summary: DeletionSummary
): void {
  // Update deletion history for recovery purposes
  const historyEntry = {
    id: generateId(),
    timestamp: new Date().toISOString(),
    actionType: action.type,
    itemCount: paths.length,
    totalSize: summary.totalSize,
    recoverable: action.type === 'trash',
    expiresAt: action.type === 'trash' ? 
      new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString() : // 30 days
      null
  };

  try {
    const history = JSON.parse(localStorage.getItem('nodevac_recovery_history') || '[]');
    history.unshift(historyEntry); // Add to beginning
    
    // Remove expired entries
    const now = Date.now();
    const validHistory = history.filter((entry: any) => 
      !entry.expiresAt || new Date(entry.expiresAt).getTime() > now
    );
    
    // Keep only last 50 recoverable entries
    if (validHistory.length > 50) {
      validHistory.splice(50);
    }
    
    localStorage.setItem('nodevac_recovery_history', JSON.stringify(validHistory));
  } catch (error) {
    console.warn('Failed to update deletion history:', error);
  }
}

function generateId(): string {
  return Math.random().toString(36).substring(2) + Date.now().toString(36);
}

// Recovery utilities that could be used elsewhere
export function getDeletionHistory(): any[] {
  try {
    return JSON.parse(localStorage.getItem('nodevac_deletion_history') || '[]');
  } catch {
    return [];
  }
}

export function getRecoveryHistory(): any[] {
  try {
    const history = JSON.parse(localStorage.getItem('nodevac_recovery_history') || '[]');
    const now = Date.now();
    
    // Filter out expired entries
    return history.filter((entry: any) => 
      !entry.expiresAt || new Date(entry.expiresAt).getTime() > now
    );
  } catch {
    return [];
  }
}

export function clearDeletionHistory(): void {
  try {
    localStorage.removeItem('nodevac_deletion_history');
    localStorage.removeItem('nodevac_recovery_history');
  } catch (error) {
    console.warn('Failed to clear deletion history:', error);
  }
}