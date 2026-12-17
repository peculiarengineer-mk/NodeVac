import { useState, useCallback } from 'react';
import { usePersistenceStore } from '../stores/persistenceStore';

export const usePersistence = () => {
  const [isProcessing, setIsProcessing] = useState(false);
  const {
    syncConfig,
    setSyncing,
    setLastSyncTime,
    addBackup,
    updateSessionMetadata
  } = usePersistenceStore();

  const syncData = useCallback(async () => {
    if (!syncConfig.enabled) return;
    
    setSyncing(true);
    setIsProcessing(true);

    try {
      // Gather all store data
      const data = {
        scanner: localStorage.getItem('scanner-store'),
        deletion: localStorage.getItem('deletion-store'),
        persistence: localStorage.getItem('persistence-store')
      };

      // Sync based on provider
      switch (syncConfig.provider) {
        case 'local':
          await syncToLocal(data);
          break;
        case 'cloud':
          await syncToCloud(data);
          break;
        case 'custom':
          await syncToCustom(data, syncConfig.endpoint!, syncConfig.apiKey);
          break;
      }

      setLastSyncTime(new Date());
      updateSessionMetadata({ exports: 1 });
    } finally {
      setSyncing(false);
      setIsProcessing(false);
    }
  }, [syncConfig, setSyncing, setLastSyncTime, updateSessionMetadata]);

  const createBackup = useCallback(async (name: string, description?: string) => {
    setIsProcessing(true);

    try {
      const data = {
        scanner: localStorage.getItem('scanner-store'),
        deletion: localStorage.getItem('deletion-store'),
        persistence: localStorage.getItem('persistence-store'),
        timestamp: new Date().toISOString()
      };

      const size = JSON.stringify(data).length;

      addBackup({
        name,
        description,
        size,
        type: 'manual'
      });

      // Save to electron store
      await window.electronAPI.persistence.saveBackup({
        name,
        data,
        description
      });

      updateSessionMetadata({ exports: 1 });
    } finally {
      setIsProcessing(false);
    }
  }, [addBackup, updateSessionMetadata]);

  const restoreBackup = useCallback(async (backupId: string) => {
    setIsProcessing(true);

    try {
      const backup = await window.electronAPI.persistence.loadBackup(backupId);
      
      if (backup.data.scanner) {
        localStorage.setItem('scanner-store', backup.data.scanner);
      }
      if (backup.data.deletion) {
        localStorage.setItem('deletion-store', backup.data.deletion);
      }
      if (backup.data.persistence) {
        localStorage.setItem('persistence-store', backup.data.persistence);
      }

      updateSessionMetadata({ imports: 1 });
      
      // Reload to apply changes
      window.location.reload();
    } finally {
      setIsProcessing(false);
    }
  }, [updateSessionMetadata]);

  const exportData = useCallback(async (backupId: string) => {
    const backup = await window.electronAPI.persistence.loadBackup(backupId);
    
    const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `backup-${backup.name}-${new Date().toISOString()}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    updateSessionMetadata({ exports: 1 });
  }, [updateSessionMetadata]);

  const importData = useCallback(async (file: File) => {
    setIsProcessing(true);

    try {
      const text = await file.text();
      const data = JSON.parse(text);

      if (data.data) {
        if (data.data.scanner) {
          localStorage.setItem('scanner-store', data.data.scanner);
        }
        if (data.data.deletion) {
          localStorage.setItem('deletion-store', data.data.deletion);
        }
        if (data.data.persistence) {
          localStorage.setItem('persistence-store', data.data.persistence);
        }

        addBackup({
          name: data.name || 'Imported Backup',
          description: 'Imported from file',
          size: text.length,
          type: 'manual'
        });

        updateSessionMetadata({ imports: 1 });
        
        // Reload to apply changes
        window.location.reload();
      }
    } finally {
      setIsProcessing(false);
    }
  }, [addBackup, updateSessionMetadata]);

  const clearAllData = useCallback(async () => {
    localStorage.removeItem('scanner-store');
    localStorage.removeItem('deletion-store');
    localStorage.removeItem('persistence-store');
    
    await window.electronAPI.persistence.clearAll();
    
    window.location.reload();
  }, []);

  // Helper functions for sync providers
  const syncToLocal = async (data: any) => {
    await window.electronAPI.persistence.syncToLocal(data);
  };

  const syncToCloud = async (data: any) => {
    // Implement cloud sync logic
    console.log('Cloud sync not yet implemented');
  };

  const syncToCustom = async (data: any, endpoint: string, apiKey?: string) => {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(apiKey && { 'Authorization': `Bearer ${apiKey}` })
      },
      body: JSON.stringify(data)
    });

    if (!response.ok) {
      throw new Error(`Sync failed: ${response.statusText}`);
    }
  };

  return {
    syncData,
    createBackup,
    restoreBackup,
    exportData,
    importData,
    clearAllData,
    isProcessing
  };
};