import { ScanResult } from './types';
import path from 'path';

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  if (bytes < 1) return `${parseFloat(bytes.toFixed(2))} B`;

  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
  const rawIndex = Math.floor(Math.log(bytes) / Math.log(k));
  const i = Math.max(0, Math.min(rawIndex, sizes.length - 1));

  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(2))} ${sizes[i]}`;
}

export function formatDuration(ms: number): string {
  if (ms < 1000) return `${ms}ms`;
  
  const seconds = Math.floor(ms / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  
  if (hours > 0) {
    return `${hours}h ${minutes % 60}m ${seconds % 60}s`;
  } else if (minutes > 0) {
    return `${minutes}m ${seconds % 60}s`;
  } else {
    return `${seconds}s`;
  }
}

export function groupByExtension(results: ScanResult[]): Map<string, ScanResult[]> {
  const grouped = new Map<string, ScanResult[]>();
  
  for (const result of results) {
    if (result.isFile && result.extension) {
      const ext = result.extension.toLowerCase();
      const existing = grouped.get(ext) || [];
      existing.push(result);
      grouped.set(ext, existing);
    }
  }
  
  return grouped;
}

export function groupByDirectory(results: ScanResult[]): Map<string, ScanResult[]> {
  const grouped = new Map<string, ScanResult[]>();
  
  for (const result of results) {
    const dir = path.dirname(result.path);
    const existing = grouped.get(dir) || [];
    existing.push(result);
    grouped.set(dir, existing);
  }
  
  return grouped;
}

export function sortResults(
  results: ScanResult[],
  sortBy: 'name' | 'size' | 'modified' | 'created' | 'extension' = 'name',
  ascending: boolean = true
): ScanResult[] {
  const sorted = [...results];
  
  sorted.sort((a, b) => {
    let comparison = 0;
    
    switch (sortBy) {
      case 'name':
        comparison = a.name.localeCompare(b.name);
        break;
      case 'size':
        comparison = (a.size || 0) - (b.size || 0);
        break;
      case 'modified':
        comparison = (a.modified?.getTime() || 0) - (b.modified?.getTime() || 0);
        break;
      case 'created':
        comparison = (a.created?.getTime() || 0) - (b.created?.getTime() || 0);
        break;
      case 'extension':
        comparison = (a.extension || '').localeCompare(b.extension || '');
        break;
    }
    
    return ascending ? comparison : -comparison;
  });
  
  return sorted;
}

export function createPatternFromExtensions(extensions: string[]): string[] {
  return extensions.map(ext => {
    const cleanExt = ext.startsWith('.') ? ext.slice(1) : ext;
    return `**/*.${cleanExt}`;
  });
}

export function createIgnorePatterns(patterns: string[]): string[] {
  const defaultIgnore = [
    '**/node_modules/**',
    '**/.git/**',
    '**/.svn/**',
    '**/.hg/**',
    '**/dist/**',
    '**/build/**',
    '**/.cache/**',
    '**/coverage/**',
    '**/.vscode/**',
    '**/.idea/**',
    '**/*.log',
    '**/.DS_Store',
    '**/Thumbs.db'
  ];
  
  return [...defaultIgnore, ...patterns];
}

export function getCommonPatterns(): { [key: string]: string[] } {
  return {
    images: ['**/*.{jpg,jpeg,png,gif,svg,webp,ico,bmp}'],
    videos: ['**/*.{mp4,avi,mov,wmv,flv,mkv,webm}'],
    audio: ['**/*.{mp3,wav,flac,aac,ogg,wma}'],
    documents: ['**/*.{pdf,doc,docx,xls,xlsx,ppt,pptx,txt,md}'],
    code: ['**/*.{js,jsx,ts,tsx,py,java,cpp,c,h,cs,rb,go,rust,php}'],
    web: ['**/*.{html,css,scss,sass,less}'],
    config: ['**/*.{json,yaml,yml,toml,ini,conf,config}'],
    archives: ['**/*.{zip,tar,gz,rar,7z,bz2}'],
    all: ['**/*']
  };
}

export function analyzePathStructure(results: ScanResult[]): {
  maxDepth: number;
  avgDepth: number;
  rootFiles: number;
  deepestPath: ScanResult | null;
} {
  if (results.length === 0) {
    return { maxDepth: 0, avgDepth: 0, rootFiles: 0, deepestPath: null };
  }
  
  let maxDepth = -1;
  let totalDepth = 0;
  let rootFiles = 0;
  let deepestPath: ScanResult | null = null;

  for (const result of results) {
    totalDepth += result.depth;

    if (result.depth === 0 && result.isFile) {
      rootFiles++;
    }

    if (result.depth > maxDepth) {
      maxDepth = result.depth;
      deepestPath = result;
    }
  }

  return {
    maxDepth: maxDepth < 0 ? 0 : maxDepth,
    avgDepth: totalDepth / results.length,
    rootFiles,
    deepestPath
  };
}