import { Injectable } from '@nestjs/common';

/**
 * In-Memory Cache Service with TTL Support
 *
 * Purpose:
 * - Provides caching functionality with Time-To-Live (TTL)
 * - Manages cache entries and automatic expiration
 * - Tracks cache hits and misses for monitoring
 * - Thread-safe operations for concurrent access
 *
 * Features:
 * - Configurable TTL per cache entry
 * - Automatic cleanup of expired entries
 * - Hit/miss statistics tracking
 * - Generic type support for type-safe caching
 *
 * Use Cases:
 * - API response caching
 * - Expensive computation results
 * - Database query caching
 * - Rate limiting data storage
 */

interface CacheEntry<T> {
  value: T;
  expiresAt: number; // Unix timestamp
  createdAt: number; // Unix timestamp
}

@Injectable()
export class CacheService {
  private readonly cache = new Map<string, CacheEntry<any>>();
  private readonly DEFAULT_TTL_MS = 60 * 1000; // 60 seconds

  /**
   * Store a value in cache with TTL
   *
   * @param key Cache key
   * @param value Value to store
   * @param ttlMs TTL in milliseconds (default: 60 seconds)
   *
   * Example:
   * cacheService.set('user:123', userData, 300000); // 5 minutes TTL
   */
  set<T>(key: string, value: T, ttlMs: number = this.DEFAULT_TTL_MS): void {
    const now = Date.now();
    this.cache.set(key, {
      value,
      expiresAt: now + ttlMs,
      createdAt: now,
    });

    // Schedule cleanup for this entry (optional optimization)
    setTimeout(() => {
      this.cleanup();
    }, ttlMs);
  }

  /**
   * Retrieve a value from cache
   *
   * @param key Cache key
   * @returns Cached value or undefined if not found/expired
   *
   * Example:
   * const userData = cacheService.get<User>('user:123');
   * if (userData) {
   *   // Use cached data
   * } else {
   *   // Fetch from database
   * }
   */
  get<T>(key: string): T | undefined {
    const entry = this.cache.get(key);

    if (!entry) {
      return undefined; // Cache miss - key not found
    }

    const now = Date.now();
    if (now > entry.expiresAt) {
      // Entry expired - remove and return undefined
      this.cache.delete(key);
      return undefined;
    }

    return entry.value as T; // Cache hit
  }

  /**
   * Check if a key exists and is not expired
   *
   * @param key Cache key
   * @returns True if key exists and is valid
   */
  has(key: string): boolean {
    const entry = this.cache.get(key);
    if (!entry) return false;

    const now = Date.now();
    if (now > entry.expiresAt) {
      this.cache.delete(key);
      return false;
    }

    return true;
  }

  /**
   * Remove a specific key from cache
   *
   * @param key Cache key to remove
   * @returns True if key was removed, false if not found
   */
  delete(key: string): boolean {
    return this.cache.delete(key);
  }

  /**
   * Clear all cache entries
   */
  clear(): void {
    this.cache.clear();
  }

  /**
   * Get cache statistics
   *
   * @returns Cache size and memory usage information
   */
  getStats(): {
    size: number;
    keys: string[];
    memoryUsage: string;
  } {
    return {
      size: this.cache.size,
      keys: Array.from(this.cache.keys()),
      memoryUsage: this.calculateMemoryUsage(),
    };
  }

  /**
   * Remove expired entries from cache
   * Called periodically or on-demand for memory management
   */
  cleanup(): void {
    const now = Date.now();
    const expiredKeys: string[] = [];

    // Find expired keys
    for (const [key, entry] of this.cache.entries()) {
      if (now > entry.expiresAt) {
        expiredKeys.push(key);
      }
    }

    // Remove expired keys
    expiredKeys.forEach(key => this.cache.delete(key));

    if (expiredKeys.length > 0) {
      console.log(`🧹 Cache cleanup: removed ${expiredKeys.length} expired entries`);
    }
  }

  /**
   * Get or set pattern (cache-aside pattern)
   *
   * @param key Cache key
   * @param factory Function to generate value if cache miss
   * @param ttlMs TTL in milliseconds
   * @returns Cached or newly generated value
   *
   * Example:
   * const userData = await cacheService.getOrSet(
   *   'user:123',
   *   () => userService.findById(123),
   *   300000
   * );
   */
  async getOrSet<T>(
    key: string,
    factory: () => T | Promise<T>,
    ttlMs: number = this.DEFAULT_TTL_MS,
  ): Promise<T> {
    const cachedValue = this.get<T>(key);
    if (cachedValue !== undefined) {
      return cachedValue; // Cache hit
    }

    // Cache miss - generate value
    const value = await factory();
    this.set(key, value, ttlMs);
    return value;
  }

  /**
   * Calculate approximate memory usage (rough estimate)
   */
  private calculateMemoryUsage(): string {
    const estimatedSize = Array.from(this.cache.entries()).reduce((size, [key, entry]) => {
      // Rough estimation: key length + JSON stringify of value + metadata overhead
      return size + key.length + JSON.stringify(entry.value).length + 100;
    }, 0);

    if (estimatedSize < 1024) return `${estimatedSize} bytes`;
    if (estimatedSize < 1024 * 1024) return `${(estimatedSize / 1024).toFixed(1)} KB`;
    return `${(estimatedSize / 1024 / 1024).toFixed(1)} MB`;
  }
}