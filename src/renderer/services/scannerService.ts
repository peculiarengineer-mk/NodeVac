import { useState, useCallback, useEffect } from 'react';

export interface ScanProgress {
  progress: number;
  current: string;
  timestamp: number;
}

export const useScannerService = () => {
  const [isScanning, setIsScanning] = useState(false);
  const [scanProgress, setScanProgress] = useState<ScanProgress | null>(null);
  const [scanResults, setScanResults] = useState<any[]>([]);

  useEffect(() => {
    // Subscribe to progress updates
    const unsubscribe = window.electronAPI.scanner.onProgress((data) => {
      setScanProgress(data);
    });

    return () => {
      unsubscribe();
    };
  }, []);

  const startScan = useCallback(async (options: any) => {
    setIsScanning(true);
    setScanProgress(null);
    setScanResults([]);

    try {
      const result = await window.electronAPI.scanner.scan(options);
      
      if (result.success) {
        setScanResults(result.data);
        return result.data;
      } else {
        throw new Error(result.error);
      }
    } finally {
      setIsScanning(false);
      setScanProgress(null);
    }
  }, []);

  const cancelScan = useCallback(async () => {
    const result = await window.electronAPI.scanner.cancel();
    if (result.success) {
      setIsScanning(false);
      setScanProgress(null);
    }
    return result;
  }, []);

  const filterResults = useCallback(async (filters: any) => {
    const result = await window.electronAPI.scanner.filter(scanResults, filters);
    if (result.success) {
      return result.data;
    }
    throw new Error(result.error);
  }, [scanResults]);

  const findDuplicates = useCallback(async () => {
    const result = await window.electronAPI.scanner.findDuplicates(scanResults);
    if (result.success) {
      return result.data;
    }
    throw new Error(result.error);
  }, [scanResults]);

  const selectDirectory = useCallback(async () => {
    const result = await window.electronAPI.scanner.selectDirectory();
    if (result.success) {
      return result.data;
    }
    return null;
  }, []);

  const exportResults = useCallback(async (format: 'json' | 'csv' | 'html') => {
    const result = await window.electronAPI.scanner.export(scanResults, format);
    if (result.success) {
      return result.data;
    }
    throw new Error(result.error);
  }, [scanResults]);

  const getStatistics = useCallback(async () => {
    const result = await window.electronAPI.scanner.getStats(scanResults);
    if (result.success) {
      return result.data;
    }
    throw new Error(result.error);
  }, [scanResults]);

  return {
    isScanning,
    scanProgress,
    scanResults,
    startScan,
    cancelScan,
    filterResults,
    findDuplicates,
    selectDirectory,
    exportResults,
    getStatistics
  };
};