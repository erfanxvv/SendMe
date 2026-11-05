interface CacheManagerOptions {
  defaultTTL?: number;
  maxSize?: number;
  enableLogging?: boolean;
}

interface CacheTimestamp {
  createdAt: number;
  ttl: number;
}

interface CacheStatsEntry {
  key: string;
  age: number;
  ttl: number;
}

interface CacheStats {
  size: number;
  maxSize: number;
  entries: CacheStatsEntry[];
}

type CacheRecord = Record<string, unknown>;

export class CacheManager<T = unknown> {
  private cache: Map<string, T>;
  private timestamps: Map<string, CacheTimestamp>;
  private defaultTTL: number;
  private maxSize: number;
  private enableLogging: boolean;

  constructor(options: CacheManagerOptions = {}) {
    this.cache = new Map<string, T>();
    this.timestamps = new Map<string, CacheTimestamp>();
    this.defaultTTL = options.defaultTTL || 5 * 60 * 1000;
    this.maxSize = options.maxSize || 100;
    this.enableLogging = options.enableLogging || false;
  }

  generateKey(
    url: string,
    params: CacheRecord = {},
    filters: CacheRecord = {}
  ): string {
    const sortedPayload = {
      url,
      params,
      filters,
    };

    const sortedParams = JSON.stringify(
      sortedPayload,
      Object.keys(sortedPayload).sort()
    );

    return btoa(sortedParams);
  }

  set(key: string, data: T, ttl: number = this.defaultTTL): void {
    if (this.cache.size >= this.maxSize) {
      const oldestKey = this.timestamps.keys().next().value;
      if (oldestKey) {
        this.delete(oldestKey);
      }
    }

    this.cache.set(key, data);
    this.timestamps.set(key, {
      createdAt: Date.now(),
      ttl,
    });

    if (this.enableLogging) {
      console.log(`[Cache] SET: ${key.substring(0, 20)}...`);
    }
  }

  get(key: string): T | null {
    if (!this.cache.has(key)) {
      return null;
    }

    const timestamp = this.timestamps.get(key);
    if (!timestamp) {
      return null;
    }

    const now = Date.now();

    if (now - timestamp.createdAt > timestamp.ttl) {
      this.delete(key);

      if (this.enableLogging) {
        console.log(`[Cache] EXPIRED: ${key.substring(0, 20)}...`);
      }

      return null;
    }

    if (this.enableLogging) {
      console.log(`[Cache] HIT: ${key.substring(0, 20)}...`);
    }

    return this.cache.get(key) ?? null;
  }

  delete(key: string): void {
    this.cache.delete(key);
    this.timestamps.delete(key);

    if (this.enableLogging) {
      console.log(`[Cache] DELETE: ${key.substring(0, 20)}...`);
    }
  }

  clear(): void {
    this.cache.clear();
    this.timestamps.clear();

    if (this.enableLogging) {
      console.log('[Cache] CLEARED');
    }
  }

  invalidateByPattern(pattern: string): void {
    const regex = new RegExp(pattern);
    const keysToDelete: string[] = [];

    for (const key of this.cache.keys()) {
      if (regex.test(atob(key))) {
        keysToDelete.push(key);
      }
    }

    keysToDelete.forEach((key) => this.delete(key));

    if (this.enableLogging) {
      console.log(
        `[Cache] INVALIDATED ${keysToDelete.length} entries matching: ${pattern}`
      );
    }
  }

  getStats(): CacheStats {
    return {
      size: this.cache.size,
      maxSize: this.maxSize,
      entries: Array.from(this.timestamps.entries()).map(([key, data]) => ({
        key: atob(key),
        age: Date.now() - data.createdAt,
        ttl: data.ttl,
      })),
    };
  }
}
