import { useState, useCallback, useEffect } from 'react';

export interface DeletionProgress {
  current: string;
  processed: number;
  total: number;
}

export const useDeletionService = () => {
  const [isDeleting, setIsDeleting] = useState(false);
  const [deletionProgress, setDeletionProgress] = useState<DeletionProgress | null>(null);

  useEffect(() => {
    // Subscribe to progress updates
    const unsubscribe = window.electronAPI.deletion.onProgress((data) => {
      setDeletionProgress(data);
    });

    return () => {
      unsubscribe();
    };
  }, []);

  const deleteFiles = useCallback(async (options: {
    paths: string[];
    moveToTrash: boolean;
    createBackup: boolean;
    backupLocation?: string;
  }) => {
    setIsDeleting(true);
    setDeletionProgress(null);

    try {
      const result = await window.electronAPI.deletion.deleteFiles(options);
      
      if (result.success) {
        return result.data;
      } else {
        throw new Error(result.error);
      }
    } finally {
      setIsDeleting(false);
      setDeletionProgress(null);
    }
  }, []);

  const cancelDeletion = useCallback(async () => {
    const result = await window.electronAPI.deletion.cancelOperation();
    if (result.success) {
      setIsDeleting(false);
      setDeletionProgress(null);
    }
    return result;
  }, []);

  const recoverFiles = useCallback(async (paths: string[]) => {
    const result = await window.electronAPI.deletion.recoverFiles(paths);
    if (result.success) {
      return result.data;
    }
    throw new Error(result.error);
  }, []);

  const getRecoveryInfo = useCallback(async () => {
    const result = await window.electronAPI.deletion.getRecoveryInfo();
    if (result.success) {
      return result.data;
    }
    throw new Error(result.error);
  }, []);

  const validatePaths = useCallback(async (paths: string[]) => {
    const result = await window.electronAPI.deletion.validatePaths(paths);
    if (result.success) {
      return result.data;
    }
    throw new Error(result.error);
  }, []);

  const emptyTrash = useCallback(async () => {
    const result = await window.electronAPI.deletion.emptyTrash();
    if (result.success) {
      return true;
    }
    throw new Error(result.error);
  }, []);

  return {
    isDeleting,
    deletionProgress,
    deleteFiles,
    cancelDeletion,
    recoverFiles,
    getRecoveryInfo,
    validatePaths,
    emptyTrash
  };
};