export interface ScanOptions {
  basePath: string;
  patterns: string[];
  ignore?: string[];
  deep?: number;
  followSymlinks?: boolean;
  showHidden?: boolean;
  onlyFiles?: boolean;
  onlyDirectories?: boolean;
}

export interface ScanResult {
  path: string;
  name: string;
  size?: number;
  isFile: boolean;
  isDirectory: boolean;
  extension?: string;
  modified?: Date;
  created?: Date;
  depth: number;
}

export interface ScanProgress {
  total: number;
  processed: number;
  current: string;
  percentage: number;
  elapsed: number;
  estimated: number;
}

export interface FilterOptions {
  minSize?: number;
  maxSize?: number;
  extensions?: string[];
  excludeHidden?: boolean;
  excludeEmpty?: boolean;
  modifiedAfter?: Date;
  modifiedBefore?: Date;
  namePattern?: RegExp;
}