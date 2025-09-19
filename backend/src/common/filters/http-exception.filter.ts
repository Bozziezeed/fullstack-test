import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Request, Response } from 'express';

/**
 * Global HTTP Exception Filter
 *
 * Purpose:
 * - Provides consistent error response format across the application
 * - Logs errors with request correlation ID for debugging
 * - Handles both HTTP exceptions and unexpected errors
 * - Includes timestamp and request path in error responses
 * - Prevents sensitive error details from leaking to clients
 *
 * Response Format:
 * {
 *   statusCode: number,
 *   timestamp: string,
 *   path: string,
 *   message: string | string[],
 *   error?: string,
 *   requestId: string
 * }
 *
 * Usage:
 * - Applied globally in main.ts
 * - Catches all unhandled exceptions in controllers
 * - Works with request ID middleware for error correlation
 */
@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(HttpExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    // Determine status code and error details
    const { status, message, error } = this.getErrorDetails(exception);

    // Create consistent error response
    const errorResponse = {
      statusCode: status,
      timestamp: new Date().toISOString(),
      path: request.url,
      message,
      ...(error && { error }), // Include error type if available
      requestId: request.id, // Correlation ID from middleware
    };

    // Log error with request correlation
    this.logError(exception, request, status);

    response.status(status).json(errorResponse);
  }

  /**
   * Extract error details from various exception types
   */
  private getErrorDetails(exception: unknown): {
    status: number;
    message: string | string[];
    error?: string;
  } {
    if (exception instanceof HttpException) {
      const response = exception.getResponse();
      const status = exception.getStatus();

      // Handle validation errors and custom exception responses
      if (typeof response === 'object' && response !== null) {
        const responseObj = response as any;
        return {
          status,
          message: responseObj.message || exception.message,
          error: responseObj.error || exception.name,
        };
      }

      return {
        status,
        message: exception.message,
        error: exception.name,
      };
    }

    // Handle unexpected errors
    const message = exception instanceof Error ? exception.message : 'Internal server error';
    return {
      status: HttpStatus.INTERNAL_SERVER_ERROR,
      message: process.env.NODE_ENV === 'production' ? 'Internal server error' : message,
      error: 'InternalServerError',
    };
  }

  /**
   * Log error with appropriate level and correlation ID
   */
  private logError(exception: unknown, request: Request, status: number) {
    const { method, url, id: requestId } = request;
    const message = exception instanceof Error ? exception.message : 'Unknown error';

    if (status >= 500) {
      // Server errors - log as error with stack trace
      this.logger.error(
        `[${requestId}] ${method} ${url} ${status} - ${message}`,
        exception instanceof Error ? exception.stack : undefined,
      );
    } else {
      // Client errors - log as warning
      this.logger.warn(`[${requestId}] ${method} ${url} ${status} - ${message}`);
    }
  }
}