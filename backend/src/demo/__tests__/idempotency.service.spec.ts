import { Test, TestingModule } from '@nestjs/testing';
import { ConflictException } from '@nestjs/common';
import { IdempotencyService } from '../idempotency.service';

// Mock UUID to have predictable but unique IDs in tests
let mockUuidCounter = 0;
jest.mock('uuid', () => ({
  v4: jest.fn(() => `mocked-uuid-${++mockUuidCounter}-1234-5678-9012`),
}));

describe('IdempotencyService', () => {
  let service: IdempotencyService;

  beforeEach(async () => {
    // Reset the mock UUID counter
    mockUuidCounter = 0;

    const module: TestingModule = await Test.createTestingModule({
      providers: [IdempotencyService],
    }).compile();

    service = module.get<IdempotencyService>(IdempotencyService);
    service.clear(); // Start with clean state
  });

  afterEach(() => {
    service.clear();
  });

  describe('processPayment', () => {
    const samplePaymentRequest = {
      amount: 1000,
      currency: 'USD',
      description: 'Test payment',
    };

    it('should create new payment for new idempotency key', async () => {
      const idempotencyKey = 'payment_12345';

      const result = await service.processPayment(idempotencyKey, samplePaymentRequest);

      expect(result).toMatchObject({
        paymentId: expect.stringMatching(/^pay_[a-z0-9]{16}$/),
        amount: 1000,
        currency: 'USD',
        status: expect.stringMatching(/^(pending|completed|failed)$/),
        description: 'Test payment',
        createdAt: expect.any(String),
      });

      // Verify ISO date format
      expect(new Date(result.createdAt).toISOString()).toBe(result.createdAt);
    });

    it('should return identical response for same idempotency key', async () => {
      const idempotencyKey = 'payment_duplicate_test';

      // First request
      const result1 = await service.processPayment(idempotencyKey, samplePaymentRequest);

      // Second request with same key
      const result2 = await service.processPayment(idempotencyKey, samplePaymentRequest);

      // Should return identical responses
      expect(result2).toEqual(result1);
    });

    it('should create different payments for different idempotency keys', async () => {
      const key1 = 'payment_key_1';
      const key2 = 'payment_key_2';

      const result1 = await service.processPayment(key1, samplePaymentRequest);
      const result2 = await service.processPayment(key2, samplePaymentRequest);

      expect(result1.paymentId).not.toBe(result2.paymentId);
      expect(result1.createdAt).not.toBe(result2.createdAt);
    });

    it('should throw ConflictException for same key with different request data', async () => {
      const idempotencyKey = 'payment_conflict_test';

      // First request
      await service.processPayment(idempotencyKey, samplePaymentRequest);

      // Second request with different amount
      const differentRequest = {
        ...samplePaymentRequest,
        amount: 2000, // Different amount
      };

      await expect(
        service.processPayment(idempotencyKey, differentRequest),
      ).rejects.toThrow(
        new ConflictException({
          message: 'Idempotency key already used with different request data',
          error: 'IdempotencyKeyConflict',
          statusCode: 409,
        }),
      );
    });

    it('should handle minimal payment request (amount only)', async () => {
      const idempotencyKey = 'payment_minimal';
      const minimalRequest = { amount: 500 };

      const result = await service.processPayment(idempotencyKey, minimalRequest);

      expect(result).toMatchObject({
        paymentId: expect.any(String),
        amount: 500,
        currency: 'USD', // Default currency
        status: expect.any(String),
        createdAt: expect.any(String),
      });
      expect(result.description).toBeUndefined();
    });

    it('should handle custom currency', async () => {
      const idempotencyKey = 'payment_euro';
      const euroRequest = {
        amount: 1000,
        currency: 'EUR',
        description: 'Euro payment',
      };

      const result = await service.processPayment(idempotencyKey, euroRequest);

      expect(result.currency).toBe('EUR');
    });

    it('should generate unique payment IDs', async () => {
      const paymentIds = new Set();

      // Create multiple payments
      for (let i = 0; i < 10; i++) {
        const key = `payment_unique_${i}`;
        const result = await service.processPayment(key, samplePaymentRequest);
        paymentIds.add(result.paymentId);
      }

      // All payment IDs should be unique
      expect(paymentIds.size).toBe(10);
    });
  });

  describe('TTL handling', () => {
    it('should return cached result for immediate duplicate request', async () => {
      const idempotencyKey = 'payment_immediate_duplicate';
      const request = { amount: 1000 };

      // First payment
      const result1 = await service.processPayment(idempotencyKey, request);

      // Immediate second payment should return cached result
      const result2 = await service.processPayment(idempotencyKey, request);

      expect(result2).toEqual(result1);
      expect(result2.paymentId).toBe(result1.paymentId);
      expect(result2.createdAt).toBe(result1.createdAt);
    });
  });

  describe('getStats', () => {
    it('should return correct statistics', async () => {
      const request = { amount: 1000 };

      // Create some payments
      await service.processPayment('key1', request);
      await service.processPayment('key2', request);
      await service.processPayment('key3', request);

      const stats = service.getStats();

      expect(stats.totalKeys).toBe(3);
      expect(stats.activeKeys).toBe(3);
      expect(stats.expiredKeys).toBe(0);
    });
  });

  describe('cleanup', () => {
    it('should not fail when called on empty store', () => {
      expect(() => service.cleanup()).not.toThrow();
      const stats = service.getStats();
      expect(stats.totalKeys).toBe(0);
    });
  });

  describe('clear', () => {
    it('should remove all entries', async () => {
      const request = { amount: 1000 };

      // Create some payments
      await service.processPayment('key1', request);
      await service.processPayment('key2', request);

      expect(service.getStats().totalKeys).toBe(2);

      service.clear();

      expect(service.getStats().totalKeys).toBe(0);
    });
  });
});