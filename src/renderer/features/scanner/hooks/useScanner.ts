import { useCallback } from 'react';
import { useScannerStore } from '../stores/scannerStore';
import { ScanOptions, ScanResult, FilterOptions } from '../types';

export const useScanner = () => {
  const {
    setResults,
    setFilteredResults,
    setIsScanning,
    setScanProgress,
    setError,
    clearResults: clearStore
  } = useScannerStore();

  const startScan = useCallback(async (options: ScanOptions) => {
    setIsScanning(true);
    setError(null);
    
    try {
      // Call the scanner service via IPC
      const results = await window.api.scanner.scan(options, (progress) => {
        setScanProgress(progress);
      });
      
      setResults(results);
      setIsScanning(false);
      setScanProgress(null);
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Scan failed');
      setIsScanning(false);
      setScanProgress(null);
    }
  }, [setResults, setIsScanning, setScanProgress, setError]);

  const stopScan = useCallback(() => {
    window.api.scanner.stop();
    setIsScanning(false);
    setScanProgress(null);
  }, [setIsScanning, setScanProgress]);

  const exportResults = useCallback(async (results: ScanResult[], format: 'json' | 'csv' | 'html') => {
    try {
      const data = formatData(results, format);
      const filename = `scan-results-${Date.now()}.${format}`;
      
      await window.api.fs.saveFile(filename, data);
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Export failed');
    }
  }, [setError]);

  const applyFilters = useCallback((filters: FilterOptions) => {
    const results = useScannerStore.getState().results;
    const filtered = filterResults(results, filters);
    setFilteredResults(filtered);
  }, [setFilteredResults]);

  const clearResults = useCallback(() => {
    clearStore();
  }, [clearStore]);

  return {
    startScan,
    stopScan,
    exportResults,
    applyFilters,
    clearResults
  };
};

function filterResults(results: ScanResult[], filters: FilterOptions): ScanResult[] {
  return results.filter(result => {
    if (filters.minSize !== undefined && (result.size || 0) < filters.minSize) {
      return false;
    }
    
    if (filters.maxSize !== undefined && (result.size || 0) > filters.maxSize) {
      return false;
    }
    
    if (filters.extensions && filters.extensions.length > 0) {
      if (!result.extension || !filters.extensions.includes(result.extension.replace('.', ''))) {
        return false;
      }
    }
    
    if (filters.excludeHidden && result.name.startsWith('.')) {
      return false;
    }
    
    if (filters.excludeEmpty && result.isFile && result.size === 0) {
      return false;
    }
    
    if (filters.namePattern && !filters.namePattern.test(result.name)) {
      return false;
    }
    
    return true;
  });
}

function formatData(results: ScanResult[], format: 'json' | 'csv' | 'html'): string {
  switch (format) {
    case 'json':
      return JSON.stringify(results, null, 2);
      
    case 'csv':
      const headers = ['Path', 'Name', 'Type', 'Size', 'Extension', 'Modified'];
      const rows = results.map(r => [
        r.path,
        r.name,
        r.isDirectory ? 'Directory' : 'File',
        r.size || '',
        r.extension || '',
        r.modified || ''
      ]);
      return [headers, ...rows].map(row => row.join(',')).join('\n');
      
    case 'html':
      return `<!DOCTYPE html>
<html>
<head>
  <title>Scan Results</title>
  <style>
    body { font-family: Arial, sans-serif; }
    table { border-collapse: collapse; width: 100%; }
    th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
    th { background-color: #f2f2f2; }
  </style>
</head>
<body>
  <h1>Scan Results</h1>
  <p>Generated: ${new Date().toLocaleString()}</p>
  <p>Total items: ${results.length}</p>
  <table>
    <tr>
      <th>Path</th>
      <th>Name</th>
      <th>Type</th>
      <th>Size</th>
      <th>Modified</th>
    </tr>
    ${results.map(r => `
    <tr>
      <td>${r.path}</td>
      <td>${r.name}</td>
      <td>${r.isDirectory ? 'Directory' : 'File'}</td>
      <td>${r.size || '-'}</td>
      <td>${r.modified || '-'}</td>
    </tr>
    `).join('')}
  </table>
</body>
</html>`;
      
    default:
      return '';
  }
}