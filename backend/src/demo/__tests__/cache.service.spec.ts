import { Test, TestingModule } from '@nestjs/testing';
import { CacheService } from '../cache.service';

describe('CacheService', () => {
  let service: CacheService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [CacheService],
    }).compile();

    service = module.get<CacheService>(CacheService);
    service.clear(); // Start with clean cache
  });

  afterEach(() => {
    service.clear();
  });

  describe('set and get', () => {
    it('should store and retrieve values', () => {
      const key = 'test-key';
      const value = { data: 'test-data' };

      service.set(key, value);
      const result = service.get(key);

      expect(result).toEqual(value);
    });

    it('should return undefined for non-existent keys', () => {
      const result = service.get('non-existent-key');
      expect(result).toBeUndefined();
    });

    it('should handle primitive values', () => {
      service.set('string-key', 'hello');
      service.set('number-key', 42);
      service.set('boolean-key', true);

      expect(service.get('string-key')).toBe('hello');
      expect(service.get('number-key')).toBe(42);
      expect(service.get('boolean-key')).toBe(true);
    });
  });

  describe('TTL functionality', () => {
    beforeEach(() => {
      jest.useFakeTimers();
    });

    afterEach(() => {
      jest.useRealTimers();
    });

    it('should return same value within TTL', () => {
      const key = 'ttl-key';
      const value = 'ttl-value';
      const ttl = 60000; // 1 minute

      service.set(key, value, ttl);

      // Check immediately
      expect(service.get(key)).toBe(value);

      // Check after 30 seconds (within TTL)
      jest.advanceTimersByTime(30000);
      expect(service.get(key)).toBe(value);
    });

    it('should return undefined after TTL expiry', () => {
      const key = 'ttl-key';
      const value = 'ttl-value';
      const ttl = 60000; // 1 minute

      service.set(key, value, ttl);

      // Check within TTL
      expect(service.get(key)).toBe(value);

      // Advance time past TTL
      jest.advanceTimersByTime(60001);

      // Should return undefined and key should be removed
      expect(service.get(key)).toBeUndefined();
    });

    it('should use default TTL when not specified', () => {
      const key = 'default-ttl-key';
      const value = 'default-ttl-value';

      service.set(key, value); // No TTL specified

      // Should be available within default TTL (60 seconds)
      jest.advanceTimersByTime(30000);
      expect(service.get(key)).toBe(value);

      // Should expire after default TTL
      jest.advanceTimersByTime(30001);
      expect(service.get(key)).toBeUndefined();
    });
  });

  describe('has', () => {
    it('should return true for existing keys', () => {
      service.set('existing-key', 'value');
      expect(service.has('existing-key')).toBe(true);
    });

    it('should return false for non-existent keys', () => {
      expect(service.has('non-existent-key')).toBe(false);
    });

    it('should return false for expired keys', () => {
      jest.useFakeTimers();

      service.set('expired-key', 'value', 1000);
      expect(service.has('expired-key')).toBe(true);

      jest.advanceTimersByTime(1001);
      expect(service.has('expired-key')).toBe(false);

      jest.useRealTimers();
    });
  });

  describe('delete', () => {
    it('should remove existing keys', () => {
      service.set('delete-key', 'value');
      expect(service.has('delete-key')).toBe(true);

      const deleted = service.delete('delete-key');
      expect(deleted).toBe(true);
      expect(service.has('delete-key')).toBe(false);
    });

    it('should return false for non-existent keys', () => {
      const deleted = service.delete('non-existent-key');
      expect(deleted).toBe(false);
    });
  });

  describe('clear', () => {
    it('should remove all keys', () => {
      service.set('key1', 'value1');
      service.set('key2', 'value2');
      service.set('key3', 'value3');

      const statsBefore = service.getStats();
      expect(statsBefore.size).toBe(3);

      service.clear();

      const statsAfter = service.getStats();
      expect(statsAfter.size).toBe(0);
      expect(service.get('key1')).toBeUndefined();
      expect(service.get('key2')).toBeUndefined();
      expect(service.get('key3')).toBeUndefined();
    });
  });

  describe('getOrSet', () => {
    it('should return cached value if exists', async () => {
      const key = 'getOrSet-key';
      const cachedValue = 'cached-value';
      const factoryValue = 'factory-value';

      service.set(key, cachedValue);

      const factory = jest.fn().mockResolvedValue(factoryValue);
      const result = await service.getOrSet(key, factory);

      expect(result).toBe(cachedValue);
      expect(factory).not.toHaveBeenCalled();
    });

    it('should call factory and cache result if key does not exist', async () => {
      const key = 'getOrSet-key';
      const factoryValue = 'factory-value';

      const factory = jest.fn().mockResolvedValue(factoryValue);
      const result = await service.getOrSet(key, factory);

      expect(result).toBe(factoryValue);
      expect(factory).toHaveBeenCalledTimes(1);
      expect(service.get(key)).toBe(factoryValue);
    });

    it('should handle async factory functions', async () => {
      const key = 'async-key';
      const factoryValue = { async: 'data' };

      const factory = jest.fn().mockImplementation(
        () => new Promise(resolve => setTimeout(() => resolve(factoryValue), 10)),
      );

      const result = await service.getOrSet(key, factory);

      expect(result).toEqual(factoryValue);
      expect(factory).toHaveBeenCalledTimes(1);
    });
  });

  describe('cleanup', () => {
    beforeEach(() => {
      jest.useFakeTimers();
    });

    afterEach(() => {
      jest.useRealTimers();
    });

    it('should remove expired entries', () => {
      // Set entries with different TTLs
      service.set('short-ttl', 'value1', 1000); // 1 second
      service.set('long-ttl', 'value2', 60000); // 1 minute

      expect(service.getStats().size).toBe(2);

      // Advance time past short TTL but before long TTL
      jest.advanceTimersByTime(1001);

      service.cleanup();

      expect(service.getStats().size).toBe(1);
      expect(service.get('short-ttl')).toBeUndefined();
      expect(service.get('long-ttl')).toBe('value2');
    });

    it('should not affect non-expired entries', () => {
      service.set('valid-key', 'value', 60000);

      service.cleanup();

      expect(service.get('valid-key')).toBe('value');
    });
  });

  describe('getStats', () => {
    it('should return cache statistics', () => {
      service.set('key1', 'value1');
      service.set('key2', { complex: 'value2' });

      const stats = service.getStats();

      expect(stats.size).toBe(2);
      expect(stats.keys).toEqual(['key1', 'key2']);
      expect(stats.memoryUsage).toMatch(/\d+(\.\d+)?\s(bytes|KB|MB)/);
    });

    it('should return empty stats for empty cache', () => {
      const stats = service.getStats();

      expect(stats.size).toBe(0);
      expect(stats.keys).toEqual([]);
      expect(stats.memoryUsage).toMatch(/\d+(\.\d+)?\sbytes/);
    });
  });
});