import { Injectable } from '@nestjs/common';
import { CacheService } from './cache.service';
import { PaginationDto, PaginatedResponse } from '../common/dto/pagination.dto';

/**
 * Demo Service for Testing Various Backend Features
 *
 * Purpose:
 * - Provides demo endpoints for testing caching, pagination, and validation
 * - Manages in-memory dataset of demo items
 * - Demonstrates cache integration with hit counting
 * - Implements pagination with stable sorting
 * - Showcases search/filter functionality
 */

export interface DemoItem {
  id: number;
  title: string;
  description: string;
  createdAt: string;
}

export interface RandomResponse {
  q: string;
  value: number;
  hits: number; // Number of times this query triggered value generation
}

@Injectable()
export class DemoService {
  private hitCounter: Map<string, number> = new Map(); // Track service-level hits
  private readonly demoItems: DemoItem[];

  constructor(private readonly cacheService: CacheService) {
    // Initialize 30 static demo items for pagination/filtering tests
    this.demoItems = Array.from({ length: 30 }, (_, i) => ({
      id: i + 1,
      title: `Item #${i + 1}`,
      description: `This is the description for demo item number ${i + 1}. It contains sample content for testing purposes.`,
      createdAt: new Date(Date.now() - Math.random() * 30 * 24 * 60 * 60 * 1000).toISOString(),
    }));
  }

  /**
   * Generate random value with caching and hit tracking
   *
   * Behavior:
   * - Same 'q' parameter within 60 seconds returns same value
   * - Hits counter tracks service computations, not responses
   * - Different 'q' parameters generate different values
   * - After TTL expiry, generates new value and increments hits
   *
   * @param q Query parameter for cache key
   * @returns Random response with hit tracking
   */
  async getRandomValue(q: string): Promise<RandomResponse> {
    const cacheKey = `random:${q}`;

    // Check cache first
    const cachedValue = this.cacheService.get<number>(cacheKey);

    if (cachedValue !== undefined) {
      // Cache hit - return cached value without incrementing hits
      const hits = this.hitCounter.get(q) || 0;
      return {
        q,
        value: cachedValue,
        hits,
      };
    }

    // Cache miss - generate new value and increment hits
    const value = Math.floor(Math.random() * 1000000);
    const hits = (this.hitCounter.get(q) || 0) + 1;

    // Update hit counter and cache
    this.hitCounter.set(q, hits);
    this.cacheService.set(cacheKey, value, 60 * 1000); // 60 seconds TTL

    console.log(`🎲 Generated new random value for q=${q}: ${value} (hits: ${hits})`);

    return {
      q,
      value,
      hits,
    };
  }

  /**
   * Get paginated and filtered demo items
   *
   * Features:
   * - Stable sorting by ID (ascending)
   * - Case-insensitive search/filter
   * - Validation of offset/limit bounds
   * - Consistent pagination metadata
   *
   * @param pagination Pagination and filter parameters
   * @returns Paginated response with items and metadata
   */
  async getDemoItems(pagination: PaginationDto): Promise<PaginatedResponse<DemoItem>> {
    const { offset = 0, limit = 20, q } = pagination;

    // Apply search filter if provided
    let filteredItems = this.demoItems;
    if (q) {
      const searchTerm = q.toLowerCase();
      filteredItems = this.demoItems.filter(item =>
        item.title.toLowerCase().includes(searchTerm) ||
        item.description.toLowerCase().includes(searchTerm)
      );
    }

    // Ensure stable sorting by ID (ascending)
    const sortedItems = [...filteredItems].sort((a, b) => a.id - b.id);

    // Apply pagination
    const items = sortedItems.slice(offset, offset + limit);
    const total = sortedItems.length;
    const hasMore = offset + limit < total;

    console.log(`📋 Demo items query: offset=${offset}, limit=${limit}, q="${q || ''}", total=${total}`);

    return {
      total,
      items,
      offset,
      limit,
      hasMore,
    };
  }

  /**
   * Get cache statistics for monitoring
   */
  getCacheStats(): {
    cache: any;
    hits: Record<string, number>;
  } {
    return {
      cache: this.cacheService.getStats(),
      hits: Object.fromEntries(this.hitCounter),
    };
  }

  /**
   * Simulate an error for testing error handling and correlation
   *
   * @throws Error Always throws a 500 error for testing
   */
  simulateError(): never {
    console.error('💥 Simulated error triggered for testing');
    throw new Error('This is a deliberate error for testing request correlation and logging');
  }

  /**
   * Clear all caches and counters (for testing)
   */
  clearAllCaches(): void {
    this.cacheService.clear();
    this.hitCounter.clear();
    console.log('🧹 All demo caches and counters cleared');
  }
}