import { useState, useCallback, useRef } from 'react';
import { 
  NodeModulesEntry, 
  ScanResult, 
  ScanProgress, 
  DeletionResult,
  DeletionProgress,
  ScanStatus,
  DeleteStatus 
} from '../types';

export function useNodeModules() {
  const [scanStatus, setScanStatus] = useState<ScanStatus>('idle');
  const [deleteStatus, setDeleteStatus] = useState<DeleteStatus>('idle');
  const [entries, setEntries] = useState<NodeModulesEntry[]>([]);
  const [selectedPaths, setSelectedPaths] = useState<Set<string>>(new Set());
  const [scanProgress, setScanProgress] = useState<ScanProgress | null>(null);
  const [deleteProgress, setDeleteProgress] = useState<DeletionProgress | null>(null);
  const [error, setError] = useState<string | null>(null);
  
  const scanProgressUnsubscribe = useRef<(() => void) | null>(null);
  const deleteProgressUnsubscribe = useRef<(() => void) | null>(null);

  const startScan = useCallback(async (scanRoot: string = '/') => {
    setScanStatus('scanning');
    setError(null);
    setScanProgress(null);
    setEntries([]);
    setSelectedPaths(new Set());

    try {
      if (scanProgressUnsubscribe.current) {
        scanProgressUnsubscribe.current();
      }

      scanProgressUnsubscribe.current = window.electron?.onScanProgress((progress) => {
        setScanProgress(progress);
      }) || null;

      const result: ScanResult = await window.electron?.scan({ root: scanRoot }) || {
        totalBytes: 0,
        entries: [],
        scannedCount: 0,
        errors: []
      };

      setEntries(result.entries);
      
      const preSelected = new Set<string>();
      result.entries.forEach(entry => {
        if (entry.ageDays > 30) {
          preSelected.add(entry.path);
        }
      });
      setSelectedPaths(preSelected);
      
      setScanStatus('complete');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Scan failed');
      setScanStatus('error');
    } finally {
      if (scanProgressUnsubscribe.current) {
        scanProgressUnsubscribe.current();
        scanProgressUnsubscribe.current = null;
      }
    }
  }, []);

  const cancelScan = useCallback(async () => {
    try {
      await window.electron?.cancelScan();
      setScanStatus('idle');
      setScanProgress(null);
      
      if (scanProgressUnsubscribe.current) {
        scanProgressUnsubscribe.current();
        scanProgressUnsubscribe.current = null;
      }
    } catch (err) {
      console.error('Failed to cancel scan:', err);
    }
  }, []);

  const deleteSelected = useCallback(async () => {
    if (selectedPaths.size === 0) return;
    
    setDeleteStatus('deleting');
    setError(null);
    setDeleteProgress(null);

    try {
      if (deleteProgressUnsubscribe.current) {
        deleteProgressUnsubscribe.current();
      }

      deleteProgressUnsubscribe.current = window.electron?.onDeletionProgress((progress) => {
        setDeleteProgress(progress);
      }) || null;

      const pathsToDelete = Array.from(selectedPaths);
      const result: DeletionResult = await window.electron?.delete(pathsToDelete) || {
        deleted: [],
        failed: [],
        bytesFreed: 0,
        errors: []
      };

      setEntries(prev => prev.filter(entry => !result.deleted.includes(entry.path)));
      setSelectedPaths(new Set());
      setDeleteStatus('complete');
      
      return result;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Deletion failed');
      setDeleteStatus('error');
      throw err;
    } finally {
      if (deleteProgressUnsubscribe.current) {
        deleteProgressUnsubscribe.current();
        deleteProgressUnsubscribe.current = null;
      }
    }
  }, [selectedPaths]);

  const toggleSelection = useCallback((path: string) => {
    setSelectedPaths(prev => {
      const newSet = new Set(prev);
      if (newSet.has(path)) {
        newSet.delete(path);
      } else {
        newSet.add(path);
      }
      return newSet;
    });
  }, []);

  const selectAllOld = useCallback(() => {
    const oldPaths = entries
      .filter(entry => entry.ageDays > 30)
      .map(entry => entry.path);
    setSelectedPaths(new Set(oldPaths));
  }, [entries]);

  const selectAllExceptRecent = useCallback(() => {
    const paths = entries
      .filter(entry => entry.ageDays > 7)
      .map(entry => entry.path);
    setSelectedPaths(new Set(paths));
  }, [entries]);

  const selectAllHuge = useCallback(() => {
    const hugePaths = entries
      .filter(entry => entry.isHuge)
      .map(entry => entry.path);
    setSelectedPaths(new Set(hugePaths));
  }, [entries]);

  const clearSelection = useCallback(() => {
    setSelectedPaths(new Set());
  }, []);

  const revealInFinder = useCallback(async (path: string) => {
    try {
      await window.electron?.revealInFinder(path);
    } catch (err) {
      console.error('Failed to reveal in finder:', err);
    }
  }, []);

  return {
    scanStatus,
    deleteStatus,
    entries,
    selectedPaths,
    scanProgress,
    deleteProgress,
    error,
    startScan,
    cancelScan,
    deleteSelected,
    toggleSelection,
    selectAllOld,
    selectAllExceptRecent,
    selectAllHuge,
    clearSelection,
    revealInFinder
  };
}