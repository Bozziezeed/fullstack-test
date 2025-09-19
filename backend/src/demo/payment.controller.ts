import {
  Controller,
  Post,
  Body,
  Headers,
  BadRequestException,
  HttpCode,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiHeader, ApiBody } from '@nestjs/swagger';
import { IdempotencyService, PaymentRequest, PaymentResponse } from './idempotency.service';

/**
 * Payment Controller for Processing Payments
 *
 * Purpose:
 * - Handles payment creation with idempotency protection
 * - Demonstrates safe payment operations with duplicate prevention
 * - Includes comprehensive Swagger documentation with examples
 */

// DTO class for Swagger documentation
export class PaymentRequestDto {
  amount: number;
  currency?: string;
  description?: string;
}

@ApiTags('Payments')
@Controller('payments')
export class PaymentController {
  constructor(
    private readonly idempotencyService: IdempotencyService,
  ) {}

  /**
   * Create payment with idempotency protection
   *
   * Demonstrates idempotency key handling for safe payment operations.
   * Same idempotency key returns identical response without creating duplicate payment.
   *
   * @param idempotencyKey Unique key from client header
   * @param paymentRequest Payment details
   * @returns Payment response (existing or newly created)
   */
  @Post()
  @HttpCode(200)
  @ApiOperation({
    summary: 'Create payment with idempotency',
    description: 'Creates payment with idempotency key protection against duplicates',
  })
  @ApiHeader({
    name: 'Idempotency-Key',
    description: 'Unique key to prevent duplicate payments',
    required: true,
    example: 'payment_12345_retry_1',
  })
  @ApiBody({
    type: PaymentRequestDto,
    description: 'Payment details',
    examples: {
      simple: {
        summary: 'Simple payment',
        value: {
          amount: 1000,
          currency: 'USD',
          description: 'Test payment',
        },
      },
      minimal: {
        summary: 'Minimal payment',
        value: {
          amount: 500,
        },
      },
    },
  })
  @ApiResponse({
    status: 200,
    description: 'Payment created or retrieved successfully',
    example: {
      paymentId: 'pay_1234567890abcdef',
      amount: 1000,
      currency: 'USD',
      status: 'pending',
      createdAt: '2024-01-01T12:00:00.000Z',
      description: 'Test payment',
    },
  })
  @ApiResponse({
    status: 400,
    description: 'Missing idempotency key',
    example: {
      statusCode: 400,
      message: 'Idempotency-Key header is required',
      error: 'Bad Request',
      timestamp: '2024-01-01T12:00:00.000Z',
      path: '/payments',
      requestId: 'req-12345-abcd',
    },
  })
  @ApiResponse({
    status: 409,
    description: 'Idempotency key conflict',
    example: {
      statusCode: 409,
      message: 'Idempotency key already used with different request data',
      error: 'IdempotencyKeyConflict',
      timestamp: '2024-01-01T12:00:00.000Z',
      path: '/payments',
      requestId: 'req-12345-abcd',
    },
  })
  async createPayment(
    @Headers('idempotency-key') idempotencyKey: string,
    @Body() paymentRequest: PaymentRequest,
  ): Promise<PaymentResponse> {
    // Validate idempotency key is provided
    if (!idempotencyKey) {
      throw new BadRequestException({
        message: 'Idempotency-Key header is required',
        error: 'Bad Request',
        statusCode: 400,
      });
    }

    // Validate payment amount
    if (!paymentRequest.amount || paymentRequest.amount <= 0) {
      throw new BadRequestException({
        message: 'Payment amount must be greater than 0',
        error: 'Bad Request',
        statusCode: 400,
      });
    }

    return this.idempotencyService.processPayment(idempotencyKey, paymentRequest);
  }
}