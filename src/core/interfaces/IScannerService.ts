import { Stats } from 'fs';

export interface IScannerService {
  scan(patterns: string[], onProgress?: ProgressCallback): Promise<ScanResult[]>;
  scanStream(patterns: string[], callback: ScanCallback, onProgress?: ProgressCallback): Promise<ScanReport>;
  filter(results: ScanResult[], options: FilterOptions): Promise<ScanResult[]>;
  findDuplicates(results: ScanResult[]): Promise<Map<string, ScanResult[]>>;
  getStats(results: ScanResult[]): Promise<ScanStats>;
  watch(patterns: string[], callback: (result: ScanResult) => void): Promise<void>;
  stop(): void;
}

export interface ScanOptions {
  basePath?: string;
  deep?: number;
  followSymbolicLinks?: boolean;
  absolute?: boolean;
  onlyFiles?: boolean;
  onlyDirectories?: boolean;
  dot?: boolean;
  stats?: boolean;
  unique?: boolean;
  markDirectories?: boolean;
  objectMode?: boolean;
  throwErrorOnBrokenSymbolicLink?: boolean;
  suppressErrors?: boolean;
  ignore?: string[];
  concurrency?: number;
}

export interface ScanResult {
  path: string;
  name: string;
  size?: number;
  isFile: boolean;
  isDirectory: boolean;
  isSymbolicLink?: boolean;
  extension?: string;
  modified?: Date;
  created?: Date;
  depth: number;
  stats?: Stats;
}

export interface ScanReport {
  totalFiles: number;
  totalDirectories: number;
  totalSize: number;
  scanDuration: number;
  errors: string[];
  patterns: string[];
  basePath: string;
  timestamp: Date;
}

export interface FilterOptions {
  minSize?: number;
  maxSize?: number;
  extensions?: string[];
  excludeHidden?: boolean;
  excludeEmpty?: boolean;
  modifiedAfter?: Date;
  modifiedBefore?: Date;
  createdAfter?: Date;
  createdBefore?: Date;
  namePattern?: RegExp;
}

export interface ScanStats {
  totalSize: number;
  averageSize: number;
  totalFiles: number;
  totalDirectories: number;
  largestFile?: ScanResult;
  smallestFile?: ScanResult;
  filesByExtension: Map<string, number>;
  depthDistribution: Map<number, number>;
}

export interface ScanProgress {
  total: number;
  processed: number;
  current: string;
  percentage: number;
  elapsed: number;
  estimated: number;
}

export type ScanCallback = (result: ScanResult) => void | Promise<void>;
export type ProgressCallback = (progress: ScanProgress) => void;
export type WatchCallback = (event: 'add' | 'change' | 'unlink', path: string) => void;