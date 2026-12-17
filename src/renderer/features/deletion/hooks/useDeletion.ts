import { useState, useCallback } from 'react';
import { useDeletionStore } from '../stores/deletionStore';

interface ValidationResult {
  hasWarnings: boolean;
  warnings: string[];
  blockedPaths: string[];
}

export const useDeletion = () => {
  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState({ current: 0, total: 0 });
  
  const {
    safetySettings,
    addToHistory,
    setDeleting,
    updateRecoveryInfo
  } = useDeletionStore();

  const validateDeletion = useCallback(async (paths: string[]): Promise<ValidationResult> => {
    const warnings: string[] = [];
    const blockedPaths: string[] = [];

    for (const path of paths) {
      // Check protected paths
      if (safetySettings.protectedPaths.some(p => path.startsWith(p))) {
        blockedPaths.push(path);
        warnings.push(`Protected path: ${path}`);
      }

      // Check system files
      if (safetySettings.skipSystemFiles && isSystemFile(path)) {
        warnings.push(`System file detected: ${path}`);
      }
    }

    return {
      hasWarnings: warnings.length > 0,
      warnings,
      blockedPaths
    };
  }, [safetySettings]);

  const processDeletion = useCallback(async (paths: string[]) => {
    setIsProcessing(true);
    setDeleting(true);
    setProgress({ current: 0, total: paths.length });

    try {
      const results = await window.electronAPI.deletion.deleteFiles({
        paths,
        moveToTrash: safetySettings.moveToTrash,
        createBackup: safetySettings.createBackup,
        backupLocation: safetySettings.backupLocation
      });

      // Update history
      for (const result of results) {
        addToHistory({
          id: crypto.randomUUID(),
          path: result.path,
          type: result.type,
          size: result.size,
          deletedAt: new Date(),
          status: result.success ? 'success' : 'failed',
          reason: result.error,
          recoverable: result.backupPath ? true : false
        });

        setProgress(prev => ({ ...prev, current: prev.current + 1 }));
      }

      // Update recovery info
      await refreshRecoveryInfo();

      return results;
    } finally {
      setIsProcessing(false);
      setDeleting(false);
      setProgress({ current: 0, total: 0 });
    }
  }, [safetySettings, addToHistory, setDeleting]);

  const recoverFiles = useCallback(async (paths: string[]) => {
    setIsProcessing(true);

    try {
      const results = await window.electronAPI.deletion.recoverFiles(paths);
      
      // Update history for recovered items
      for (const result of results) {
        if (result.success) {
          addToHistory({
            id: crypto.randomUUID(),
            path: result.path,
            type: result.type,
            size: result.size,
            deletedAt: new Date(),
            status: 'recovered',
            recoverable: false
          });
        }
      }

      await refreshRecoveryInfo();
      return results;
    } finally {
      setIsProcessing(false);
    }
  }, [addToHistory]);

  const cancelDeletion = useCallback(() => {
    window.electronAPI.deletion.cancelOperation();
    setDeleting(false);
    setIsProcessing(false);
  }, [setDeleting]);

  const refreshRecoveryInfo = useCallback(async () => {
    const info = await window.electronAPI.deletion.getRecoveryInfo();
    updateRecoveryInfo(info);
  }, [updateRecoveryInfo]);

  const isSystemFile = (path: string): boolean => {
    const systemPaths = ['/System', '/Library', 'C:\\Windows', 'C:\\Program Files'];
    return systemPaths.some(sp => path.startsWith(sp));
  };

  return {
    processDeletion,
    recoverFiles,
    validateDeletion,
    cancelDeletion,
    isProcessing,
    progress,
    refreshRecoveryInfo
  };
};