import { useState, useCallback } from 'react';

export const usePersistenceService = () => {
  const [isProcessing, setIsProcessing] = useState(false);

  const saveBackup = useCallback(async (backup: {
    name: string;
    data: any;
    description?: string;
  }) => {
    setIsProcessing(true);
    try {
      const result = await window.electronAPI.persistence.saveBackup(backup);
      if (result.success) {
        return result.data;
      }
      throw new Error(result.error);
    } finally {
      setIsProcessing(false);
    }
  }, []);

  const loadBackup = useCallback(async (id: string) => {
    setIsProcessing(true);
    try {
      const result = await window.electronAPI.persistence.loadBackup(id);
      if (result.success) {
        return result.data;
      }
      throw new Error(result.error);
    } finally {
      setIsProcessing(false);
    }
  }, []);

  const listBackups = useCallback(async () => {
    const result = await window.electronAPI.persistence.listBackups();
    if (result.success) {
      return result.data;
    }
    throw new Error(result.error);
  }, []);

  const deleteBackup = useCallback(async (id: string) => {
    const result = await window.electronAPI.persistence.deleteBackup(id);
    if (result.success) {
      return true;
    }
    throw new Error(result.error);
  }, []);

  const syncToLocal = useCallback(async (data: any) => {
    setIsProcessing(true);
    try {
      const result = await window.electronAPI.persistence.syncToLocal(data);
      if (result.success) {
        return result.data;
      }
      throw new Error(result.error);
    } finally {
      setIsProcessing(false);
    }
  }, []);

  const loadFromSync = useCallback(async () => {
    setIsProcessing(true);
    try {
      const result = await window.electronAPI.persistence.loadFromSync();
      if (result.success) {
        return result.data;
      }
      throw new Error(result.error);
    } finally {
      setIsProcessing(false);
    }
  }, []);

  const exportData = useCallback(async (data: any) => {
    const result = await window.electronAPI.persistence.exportData(data);
    if (result.success) {
      return result.data;
    }
    throw new Error(result.error);
  }, []);

  const importData = useCallback(async () => {
    setIsProcessing(true);
    try {
      const result = await window.electronAPI.persistence.importData();
      if (result.success) {
        return result.data;
      }
      throw new Error(result.error);
    } finally {
      setIsProcessing(false);
    }
  }, []);

  const clearAll = useCallback(async () => {
    const result = await window.electronAPI.persistence.clearAll();
    if (result.success) {
      return true;
    }
    throw new Error(result.error);
  }, []);

  const getStorageInfo = useCallback(async () => {
    const result = await window.electronAPI.persistence.getStorageInfo();
    if (result.success) {
      return result.data;
    }
    throw new Error(result.error);
  }, []);

  return {
    isProcessing,
    saveBackup,
    loadBackup,
    listBackups,
    deleteBackup,
    syncToLocal,
    loadFromSync,
    exportData,
    importData,
    clearAll,
    getStorageInfo
  };
};