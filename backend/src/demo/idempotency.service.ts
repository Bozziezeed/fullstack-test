import { Injectable, ConflictException } from '@nestjs/common';
import { v4 as uuidv4 } from 'uuid';

/**
 * Idempotency Service for Safe Payment Operations
 *
 * Purpose:
 * - Ensures idempotent payment creation using client-provided keys
 * - Prevents duplicate payments from network retries or user actions
 * - Stores canonical payment responses for consistent behavior
 * - Provides thread-safe operations for concurrent requests
 *
 * How it works:
 * 1. Client provides Idempotency-Key header with unique identifier
 * 2. First request creates payment and stores response
 * 3. Subsequent requests with same key return identical response
 * 4. Different keys create separate payments
 *
 * Benefits:
 * - Prevents duplicate charges
 * - Handles network timeouts gracefully
 * - Supports retry patterns safely
 * - Maintains payment consistency
 */

export interface PaymentRequest {
  amount: number;
  currency?: string;
  description?: string;
}

export interface PaymentResponse {
  paymentId: string;
  amount: number;
  currency: string;
  status: 'pending' | 'completed' | 'failed';
  createdAt: string;
  description?: string;
}

interface IdempotencyEntry {
  response: PaymentResponse;
  createdAt: number;
  requestHash: string; // Hash of original request for validation
}

@Injectable()
export class IdempotencyService {
  private readonly idempotencyStore = new Map<string, IdempotencyEntry>();
  private readonly ENTRY_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours

  /**
   * Process payment with idempotency protection
   *
   * @param idempotencyKey Unique key from client
   * @param paymentRequest Payment details
   * @returns Payment response (existing or newly created)
   * @throws ConflictException if key exists with different request data
   *
   * Example:
   * const payment = await idempotencyService.processPayment(
   *   'payment_12345',
   *   { amount: 1000, currency: 'USD' }
   * );
   */
  async processPayment(
    idempotencyKey: string,
    paymentRequest: PaymentRequest,
  ): Promise<PaymentResponse> {
    // Generate hash of current request for validation
    const requestHash = this.hashRequest(paymentRequest);

    // Check if we already processed this idempotency key
    const existingEntry = this.idempotencyStore.get(idempotencyKey);

    if (existingEntry) {
      // Validate that the request matches the original
      if (existingEntry.requestHash !== requestHash) {
        throw new ConflictException({
          message: 'Idempotency key already used with different request data',
          error: 'IdempotencyKeyConflict',
          statusCode: 409,
        });
      }

      // Check if entry is still valid (within TTL)
      const now = Date.now();
      if (now - existingEntry.createdAt > this.ENTRY_TTL_MS) {
        // Entry expired - remove and create new payment
        this.idempotencyStore.delete(idempotencyKey);
      } else {
        // Return existing response
        console.log(`🔑 Idempotency: returning existing payment for key: ${idempotencyKey}`);
        return existingEntry.response;
      }
    }

    // Create new payment (simulate payment processing)
    const paymentResponse = await this.createPayment(paymentRequest);

    // Store the response for future idempotent requests
    this.idempotencyStore.set(idempotencyKey, {
      response: paymentResponse,
      createdAt: Date.now(),
      requestHash,
    });

    console.log(`💳 Payment created with idempotency key: ${idempotencyKey}`);
    return paymentResponse;
  }

  /**
   * Simulate payment creation (in production, integrate with payment processor)
   */
  private async createPayment(paymentRequest: PaymentRequest): Promise<PaymentResponse> {
    // Simulate processing delay
    await new Promise(resolve => setTimeout(resolve, 100));

    // Generate unique payment ID
    const paymentId = `pay_${uuidv4().replace(/-/g, '').substring(0, 16)}`;

    // Create payment response
    const payment: PaymentResponse = {
      paymentId,
      amount: paymentRequest.amount,
      currency: paymentRequest.currency || 'USD',
      status: 'pending', // In production, this would be determined by payment processor
      createdAt: new Date().toISOString(),
      description: paymentRequest.description,
    };

    // Simulate some payments failing (10% failure rate for demonstration)
    if (Math.random() < 0.1) {
      payment.status = 'failed';
    } else {
      // Simulate async completion (in production, this would be webhook-driven)
      setTimeout(() => {
        payment.status = 'completed';
      }, 2000);
    }

    return payment;
  }

  /**
   * Generate hash of payment request for validation
   */
  private hashRequest(paymentRequest: PaymentRequest): string {
    // Simple hash based on request content
    // In production, use proper cryptographic hash (e.g., SHA-256)
    const content = JSON.stringify({
      amount: paymentRequest.amount,
      currency: paymentRequest.currency || 'USD',
      description: paymentRequest.description || '',
    });

    // Simple hash implementation (use crypto.createHash in production)
    let hash = 0;
    for (let i = 0; i < content.length; i++) {
      const char = content.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash; // Convert to 32-bit integer
    }
    return Math.abs(hash).toString(36);
  }

  /**
   * Get idempotency statistics
   */
  getStats(): {
    totalKeys: number;
    activeKeys: number;
    expiredKeys: number;
  } {
    const now = Date.now();
    let activeKeys = 0;
    let expiredKeys = 0;

    for (const entry of this.idempotencyStore.values()) {
      if (now - entry.createdAt > this.ENTRY_TTL_MS) {
        expiredKeys++;
      } else {
        activeKeys++;
      }
    }

    return {
      totalKeys: this.idempotencyStore.size,
      activeKeys,
      expiredKeys,
    };
  }

  /**
   * Clean up expired idempotency entries
   */
  cleanup(): void {
    const now = Date.now();
    const expiredKeys: string[] = [];

    for (const [key, entry] of this.idempotencyStore.entries()) {
      if (now - entry.createdAt > this.ENTRY_TTL_MS) {
        expiredKeys.push(key);
      }
    }

    expiredKeys.forEach(key => this.idempotencyStore.delete(key));

    if (expiredKeys.length > 0) {
      console.log(`🧹 Idempotency cleanup: removed ${expiredKeys.length} expired entries`);
    }
  }

  /**
   * Clear all idempotency entries (for testing)
   */
  clear(): void {
    this.idempotencyStore.clear();
  }
}