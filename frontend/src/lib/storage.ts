/**
 * LocalStorage Helper Utilities
 *
 * Purpose:
 * - Provides type-safe localStorage operations
 * - Handles JSON serialization/deserialization
 * - Implements caching with TTL support
 * - Graceful error handling for storage operations
 *
 * Features:
 * - Generic type support for stored data
 * - Automatic JSON parsing and stringifying
 * - TTL-based expiration for cached data
 * - Fallback handling when localStorage is unavailable
 */

/**
 * Cache entry with TTL support
 */
interface CacheEntry<T> {
  data: T;
  timestamp: number;
  ttl?: number; // Time to live in milliseconds
}

/**
 * Storage utility class with type safety
 */
class Storage {
  private isAvailable(): boolean {
    try {
      const test = '__storage_test__';
      localStorage.setItem(test, test);
      localStorage.removeItem(test);
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Store data in localStorage with optional TTL
   */
  set<T>(key: string, value: T, ttl?: number): boolean {
    if (!this.isAvailable()) {
      console.warn('localStorage is not available');
      return false;
    }

    try {
      const entry: CacheEntry<T> = {
        data: value,
        timestamp: Date.now(),
        ttl,
      };

      localStorage.setItem(key, JSON.stringify(entry));
      return true;
    } catch (error) {
      console.error('Failed to store data:', error);
      return false;
    }
  }

  /**
   * Get data from localStorage with TTL check
   */
  get<T>(key: string): T | null {
    if (!this.isAvailable()) {
      return null;
    }

    try {
      const item = localStorage.getItem(key);
      if (!item) return null;

      const entry: CacheEntry<T> = JSON.parse(item);

      // Check if item has expired
      if (entry.ttl && Date.now() - entry.timestamp > entry.ttl) {
        this.remove(key);
        return null;
      }

      return entry.data;
    } catch (error) {
      console.error('Failed to retrieve data:', error);
      this.remove(key); // Clean up corrupted data
      return null;
    }
  }

  /**
   * Remove data from localStorage
   */
  remove(key: string): void {
    if (!this.isAvailable()) return;

    try {
      localStorage.removeItem(key);
    } catch (error) {
      console.error('Failed to remove data:', error);
    }
  }

  /**
   * Clear all localStorage data
   */
  clear(): void {
    if (!this.isAvailable()) return;

    try {
      localStorage.clear();
    } catch (error) {
      console.error('Failed to clear localStorage:', error);
    }
  }

  /**
   * Check if key exists and is valid (not expired)
   */
  has(key: string): boolean {
    return this.get(key) !== null;
  }

  /**
   * Get multiple keys at once
   */
  getMultiple<T>(keys: string[]): Record<string, T | null> {
    const result: Record<string, T | null> = {};
    keys.forEach(key => {
      result[key] = this.get<T>(key);
    });
    return result;
  }

  /**
   * Set multiple key-value pairs at once
   */
  setMultiple<T>(entries: Record<string, T>, ttl?: number): boolean {
    let allSuccess = true;
    Object.entries(entries).forEach(([key, value]) => {
      if (!this.set(key, value, ttl)) {
        allSuccess = false;
      }
    });
    return allSuccess;
  }
}

// Export singleton instance
export const storage = new Storage();

/**
 * Specialized cache for articles with built-in TTL
 */
export const articlesCache = {
  // Cache key constants
  ARTICLES_LIST_KEY: 'articles_list',
  ARTICLE_DETAIL_PREFIX: 'article_detail_',

  // Default TTL: 5 minutes
  DEFAULT_TTL: 5 * 60 * 1000,

  /**
   * Cache articles list with search parameters as key suffix
   */
  setArticlesList(
    articles: any[],
    searchParams: { offset?: number; limit?: number; q?: string } = {},
    ttl = articlesCache.DEFAULT_TTL
  ): void {
    const cacheKey = articlesCache.buildListCacheKey(searchParams);
    storage.set(cacheKey, articles, ttl);
  },

  /**
   * Get cached articles list
   */
  getArticlesList(
    searchParams: { offset?: number; limit?: number; q?: string } = {}
  ): any[] | null {
    const cacheKey = articlesCache.buildListCacheKey(searchParams);
    return storage.get<any[]>(cacheKey);
  },

  /**
   * Cache single article details
   */
  setArticleDetail(id: number, article: any, ttl = articlesCache.DEFAULT_TTL): void {
    const cacheKey = `${articlesCache.ARTICLE_DETAIL_PREFIX}${id}`;
    storage.set(cacheKey, article, ttl);
  },

  /**
   * Get cached article details
   */
  getArticleDetail(id: number): any | null {
    const cacheKey = `${articlesCache.ARTICLE_DETAIL_PREFIX}${id}`;
    return storage.get<any>(cacheKey);
  },

  /**
   * Clear all articles cache
   */
  clearArticlesCache(): void {
    const keys = Object.keys(localStorage).filter(
      key =>
        key.includes(articlesCache.ARTICLES_LIST_KEY) ||
        key.includes(articlesCache.ARTICLE_DETAIL_PREFIX)
    );

    keys.forEach(key => storage.remove(key));
  },

  /**
   * Build cache key for articles list based on search parameters
   */
  buildListCacheKey(params: { offset?: number; limit?: number; q?: string }): string {
    const { offset = 0, limit = 20, q = '' } = params;
    return `${articlesCache.ARTICLES_LIST_KEY}_${offset}_${limit}_${q}`;
  },

  /**
   * Check if we have cached articles for offline fallback
   */
  hasOfflineArticles(): boolean {
    // Check for any cached articles list (any parameters)
    const keys = Object.keys(localStorage).filter(key =>
      key.includes(articlesCache.ARTICLES_LIST_KEY)
    );
    return keys.length > 0;
  },

  /**
   * Get latest cached articles for offline fallback
   */
  getOfflineArticles(): any[] | null {
    const keys = Object.keys(localStorage).filter(key =>
      key.includes(articlesCache.ARTICLES_LIST_KEY)
    );

    if (keys.length === 0) return null;

    // Find the most recently cached articles
    let latestKey = keys[0];
    let latestTimestamp = 0;

    keys.forEach(key => {
      const cached = storage.get<any[]>(key.replace('articles_list_', ''));
      if (cached) {
        const entry = JSON.parse(localStorage.getItem(key) || '{}');
        if (entry.timestamp > latestTimestamp) {
          latestTimestamp = entry.timestamp;
          latestKey = key;
        }
      }
    });

    return storage.get<any[]>(latestKey.replace('articles_list_', ''));
  },
};

/**
 * Auth-specific storage utilities
 */
export const authStorage = {
  TOKEN_KEY: 'authToken',
  USER_KEY: 'currentUser',

  /**
   * Store authentication token
   */
  setToken(token: string): void {
    storage.set(authStorage.TOKEN_KEY, token);
  },

  /**
   * Get authentication token
   */
  getToken(): string | null {
    return storage.get<string>(authStorage.TOKEN_KEY);
  },

  /**
   * Remove authentication token
   */
  removeToken(): void {
    storage.remove(authStorage.TOKEN_KEY);
  },

  /**
   * Store current user data
   */
  setUser(user: { id: string; email: string }): void {
    storage.set(authStorage.USER_KEY, user);
  },

  /**
   * Get current user data
   */
  getUser(): { id: string; email: string } | null {
    return storage.get<{ id: string; email: string }>(authStorage.USER_KEY);
  },

  /**
   * Remove current user data
   */
  removeUser(): void {
    storage.remove(authStorage.USER_KEY);
  },

  /**
   * Clear all auth-related data
   */
  clearAuth(): void {
    authStorage.removeToken();
    authStorage.removeUser();
  },

  /**
   * Check if user is authenticated based on stored token
   */
  isAuthenticated(): boolean {
    return !!authStorage.getToken();
  },
};
