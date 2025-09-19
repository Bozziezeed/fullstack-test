import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
  Logger,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';
import { Request, Response } from 'express';

/**
 * Global logging interceptor for request/response tracing
 *
 * Purpose:
 * - Logs all HTTP requests with correlation ID
 * - Measures response time for performance monitoring
 * - Provides structured logging format for debugging
 * - Includes request method, URL, status code, and duration
 *
 * Log Format: [<request-id>] <METHOD> <URL> <STATUS> <DURATION>ms
 *
 * Usage:
 * - Applied globally in main.ts
 * - Runs after middleware but before controller execution
 * - Leverages request ID from RequestIdMiddleware
 */
@Injectable()
export class LoggingInterceptor implements NestInterceptor {
  private readonly logger = new Logger(LoggingInterceptor.name);

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const ctx = context.switchToHttp();
    const request = ctx.getRequest<Request>();
    const response = ctx.getResponse<Response>();

    const { method, url, id: requestId } = request;
    const startTime = Date.now();

    // Log request initiation with correlation ID
    this.logger.log(`[${requestId}] ${method} ${url} - Started`);

    return next.handle().pipe(
      tap({
        next: () => {
          // Log successful response with timing
          const duration = Date.now() - startTime;
          const { statusCode } = response;
          this.logger.log(
            `[${requestId}] ${method} ${url} ${statusCode} ${duration}ms`,
          );
        },
        error: (error) => {
          // Log error response with timing and error details
          const duration = Date.now() - startTime;
          const statusCode = error.status || 500;
          this.logger.error(
            `[${requestId}] ${method} ${url} ${statusCode} ${duration}ms - Error: ${error.message}`,
          );
        },
      }),
    );
  }
}