import { Injectable, NestMiddleware } from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';
import { v4 as uuidv4 } from 'uuid';

/**
 * Middleware to handle request ID generation and propagation
 *
 * Purpose:
 * - Generates a unique ID for each request if not provided
 * - Attaches the ID to the request object for use in controllers
 * - Sets the ID in response headers for client correlation
 * - Enables request tracing across the application lifecycle
 *
 * Usage:
 * - Applied globally in main.ts before other middleware/interceptors
 * - Request ID is available via req.id in controllers
 * - Frontend can read x-request-id from response headers
 */
@Injectable()
export class RequestIdMiddleware implements NestMiddleware {
  use(req: Request, res: Response, next: NextFunction) {
    // Extract request ID from header or generate new UUID v4
    const requestId = req.headers['x-request-id'] as string || uuidv4();

    // Attach to request object for use throughout the application
    req.id = requestId;

    // Set response header for client correlation
    res.setHeader('x-request-id', requestId);

    next();
  }
}

// Extend Express Request interface to include id property
declare global {
  namespace Express {
    interface Request {
      id: string;
    }
  }
}