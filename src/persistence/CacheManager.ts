import { CacheOptions } from './types';

interface CacheEntry<T> {
  key: string;
  value: T;
  expires: number;
  accessCount: number;
  lastAccess: number;
  size: number;
}

export class CacheManager<T = any> {
  private cache: Map<string, CacheEntry<T>>;
  private options: Required<CacheOptions>;
  private currentSize: number;
  private accessOrder: string[];
  private frequencyMap: Map<string, number>;

  constructor(options: CacheOptions = {}) {
    this.cache = new Map();
    this.options = {
      ttl: options.ttl || 300000, // 5 minutes default
      maxSize: options.maxSize || 100 * 1024 * 1024, // 100MB default
      strategy: options.strategy || 'lru'
    };
    this.currentSize = 0;
    this.accessOrder = [];
    this.frequencyMap = new Map();
  }

  set(key: string, value: T, ttl?: number): void {
    const size = this.calculateSize(value);
    const expires = Date.now() + (ttl ?? this.options.ttl);

    // Remove old entry first so its size is subtracted before checking maxSize
    if (this.cache.has(key)) {
      this.remove(key);
    }

    // Reject/skip caching items larger than maxSize
    if (size > this.options.maxSize) {
      return;
    }

    // Evict only the excess space needed
    const excess = (this.currentSize + size) - this.options.maxSize;
    if (excess > 0) {
      this.evict(excess);
    }

    const entry: CacheEntry<T> = {
      key,
      value,
      expires,
      accessCount: 0,
      lastAccess: Date.now(),
      size
    };

    this.cache.set(key, entry);
    this.currentSize += size;
    this.updateAccessTracking(key);
  }

  get(key: string): T | undefined {
    const entry = this.cache.get(key);

    if (!entry) {
      return undefined;
    }

    // Check if expired
    if (entry.expires < Date.now()) {
      this.remove(key);
      return undefined;
    }

    // Update access tracking
    entry.accessCount++;
    entry.lastAccess = Date.now();
    this.updateAccessTracking(key);

    return entry.value;
  }

  has(key: string): boolean {
    const entry = this.cache.get(key);
    
    if (!entry) {
      return false;
    }

    if (entry.expires < Date.now()) {
      this.remove(key);
      return false;
    }

    return true;
  }

  remove(key: string): boolean {
    const entry = this.cache.get(key);
    
    if (!entry) {
      return false;
    }

    this.cache.delete(key);
    this.currentSize -= entry.size;
    
    // Remove from access tracking
    const index = this.accessOrder.indexOf(key);
    if (index > -1) {
      this.accessOrder.splice(index, 1);
    }
    
    this.frequencyMap.delete(key);
    
    return true;
  }

  clear(): void {
    this.cache.clear();
    this.currentSize = 0;
    this.accessOrder = [];
    this.frequencyMap.clear();
  }

  private evict(requiredSpace: number): void {
    const strategy = this.options.strategy;
    let freedSpace = 0;

    while (freedSpace < requiredSpace && this.cache.size > 0) {
      let keyToEvict: string | undefined;

      switch (strategy) {
        case 'lru':
          keyToEvict = this.getLRUKey();
          break;
        case 'lfu':
          keyToEvict = this.getLFUKey();
          break;
        case 'fifo':
          keyToEvict = this.getFIFOKey();
          break;
      }

      if (keyToEvict) {
        const entry = this.cache.get(keyToEvict);
        if (entry) {
          freedSpace += entry.size;
          this.remove(keyToEvict);
        }
      } else {
        break;
      }
    }
  }

  private getLRUKey(): string | undefined {
    let oldestKey: string | undefined;
    let oldestAccess = Infinity;

    for (const [key, entry] of this.cache) {
      if (entry.lastAccess < oldestAccess) {
        oldestAccess = entry.lastAccess;
        oldestKey = key;
      }
    }

    return oldestKey;
  }

  private getLFUKey(): string | undefined {
    let leastFreqKey: string | undefined;
    let leastFreq = Infinity;

    for (const [key, entry] of this.cache) {
      if (entry.accessCount < leastFreq) {
        leastFreq = entry.accessCount;
        leastFreqKey = key;
      }
    }

    return leastFreqKey;
  }

  private getFIFOKey(): string | undefined {
    return this.accessOrder[0];
  }

  private updateAccessTracking(key: string): void {
    // Update access order for LRU
    const index = this.accessOrder.indexOf(key);
    if (index > -1) {
      this.accessOrder.splice(index, 1);
    }
    this.accessOrder.push(key);

    // Update frequency map for LFU
    const freq = this.frequencyMap.get(key) || 0;
    this.frequencyMap.set(key, freq + 1);
  }

  private calculateSize(value: any): number {
    // Rough estimation of object size in bytes
    if (value === undefined) {
      return 0;
    }
    try {
      const str = JSON.stringify(value);
      if (str === undefined) {
        return 0;
      }
      return str.length * 2; // Assuming 2 bytes per character
    } catch {
      return String(value).length * 2;
    }
  }

  // Utility methods
  getSize(): number {
    return this.currentSize;
  }

  getCount(): number {
    return this.cache.size;
  }

  getKeys(): string[] {
    return Array.from(this.cache.keys());
  }

  getStats(): {
    size: number;
    count: number;
    hitRate: number;
    maxSize: number;
    strategy: string;
  } {
    let totalHits = 0;
    let totalAccess = 0;

    for (const entry of this.cache.values()) {
      totalAccess += entry.accessCount + 1;
      totalHits += entry.accessCount;
    }

    return {
      size: this.currentSize,
      count: this.cache.size,
      hitRate: totalAccess > 0 ? totalHits / totalAccess : 0,
      maxSize: this.options.maxSize,
      strategy: this.options.strategy
    };
  }

  // Preload cache with data
  preload(data: Array<{ key: string; value: T; ttl?: number }>): void {
    for (const item of data) {
      this.set(item.key, item.value, item.ttl);
    }
  }

  // Warm up cache by accessing frequently used keys
  warmup(keys: string[]): void {
    for (const key of keys) {
      this.get(key);
    }
  }

  // Clean expired entries
  cleanExpired(): number {
    const now = Date.now();
    let removed = 0;

    for (const [key, entry] of this.cache) {
      if (entry.expires < now) {
        this.remove(key);
        removed++;
      }
    }

    return removed;
  }

  // Serialize cache for persistence
  serialize(): string {
    const data: any[] = [];

    for (const [key, entry] of this.cache) {
      data.push({
        key,
        value: entry.value,
        expires: entry.expires,
        accessCount: entry.accessCount
      });
    }

    return JSON.stringify(data);
  }

  // Deserialize cache from persistence
  deserialize(data: string): void {
    try {
      const parsed = JSON.parse(data);
      
      if (Array.isArray(parsed)) {
        this.clear();
        
        for (const item of parsed) {
          const ttl = item.expires - Date.now();
          if (ttl > 0) {
            this.set(item.key, item.value, ttl);
            
            // Restore access count
            const entry = this.cache.get(item.key);
            if (entry) {
              entry.accessCount = item.accessCount || 0;
            }
          }
        }
      }
    } catch (error) {
      console.error('Failed to deserialize cache:', error);
    }
  }
}

// Decorator for automatic caching
export function Cacheable(ttl?: number) {
  return function(target: any, propertyKey: string, descriptor: PropertyDescriptor) {
    const originalMethod = descriptor.value;
    const cache = new CacheManager();

    descriptor.value = async function(...args: any[]) {
      const cacheKey = `${propertyKey}:${JSON.stringify(args)}`;
      
      // Check cache
      const cached = cache.get(cacheKey);
      if (cached !== undefined) {
        return cached;
      }

      // Call original method
      const result = await originalMethod.apply(this, args);
      
      // Cache result
      cache.set(cacheKey, result, ttl);
      
      return result;
    };

    return descriptor;
  };
}