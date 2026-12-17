import { Stats } from 'fs';

export interface ScanOptions {
  patterns?: string[];
  ignore?: string[];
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
  concurrency?: number;
}

export interface ScanResult {
  path: string;
  name: string;
  size?: number;
  modified?: Date;
  created?: Date;
  isFile: boolean;
  isDirectory: boolean;
  isSymbolicLink: boolean;
  extension?: string;
  depth: number;
  stats?: Stats;
}

export interface ScanProgress {
  total: number;
  processed: number;
  current: string;
  percentage: number;
  elapsed: number;
  estimated: number;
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
  modifiedAfter?: Date;
  modifiedBefore?: Date;
  createdAfter?: Date;
  createdBefore?: Date;
  namePattern?: RegExp;
  excludeHidden?: boolean;
  excludeEmpty?: boolean;
}

export type ScanCallback = (result: ScanResult) => void | Promise<void>;
export type ProgressCallback = (progress: ScanProgress) => void;