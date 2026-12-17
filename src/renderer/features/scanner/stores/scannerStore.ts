import { create } from 'zustand';
import { ScanResult, FilterOptions, ScanProgress } from '../types';

interface ScannerState {
  results: ScanResult[];
  filteredResults: ScanResult[];
  isScanning: boolean;
  scanProgress: ScanProgress | null;
  error: string | null;
  filters: FilterOptions;
  selectedItems: Set<string>;
  
  setResults: (results: ScanResult[]) => void;
  setFilteredResults: (results: ScanResult[]) => void;
  setIsScanning: (isScanning: boolean) => void;
  setScanProgress: (progress: ScanProgress | null) => void;
  setError: (error: string | null) => void;
  setFilters: (filters: FilterOptions) => void;
  setSelectedItems: (items: Set<string>) => void;
  clearResults: () => void;
  reset: () => void;
}

export const useScannerStore = create<ScannerState>((set) => ({
  results: [],
  filteredResults: [],
  isScanning: false,
  scanProgress: null,
  error: null,
  filters: {},
  selectedItems: new Set(),
  
  setResults: (results) => set({ results, filteredResults: results }),
  setFilteredResults: (filteredResults) => set({ filteredResults }),
  setIsScanning: (isScanning) => set({ isScanning }),
  setScanProgress: (scanProgress) => set({ scanProgress }),
  setError: (error) => set({ error }),
  setFilters: (filters) => set({ filters }),
  setSelectedItems: (selectedItems) => set({ selectedItems }),
  
  clearResults: () => set({
    results: [],
    filteredResults: [],
    selectedItems: new Set(),
    error: null
  }),
  
  reset: () => set({
    results: [],
    filteredResults: [],
    isScanning: false,
    scanProgress: null,
    error: null,
    filters: {},
    selectedItems: new Set()
  })
}));