import { Module } from '@nestjs/common';
import { DemoController } from './demo.controller';
import { PaymentController } from './payment.controller';
import { DemoService } from './demo.service';
import { CacheService } from './cache.service';
import { IdempotencyService } from './idempotency.service';

/**
 * Demo Module
 *
 * Purpose:
 * - Provides demonstration endpoints for various backend features
 * - Includes caching with TTL functionality
 * - Demonstrates idempotency key handling for payments
 * - Showcases error handling and request correlation
 * - Implements pagination and validation examples
 *
 * Services:
 * - DemoService: Main demo logic and item management
 * - CacheService: In-memory caching with TTL support
 * - IdempotencyService: Idempotency key management for payments
 */
@Module({
  controllers: [DemoController, PaymentController],
  providers: [DemoService, CacheService, IdempotencyService],
  exports: [CacheService, IdempotencyService], // Export for other modules
})
export class DemoModule {}