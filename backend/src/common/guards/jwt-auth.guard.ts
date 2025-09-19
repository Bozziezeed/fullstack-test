import {
  Injectable,
  CanActivate,
  ExecutionContext,
  UnauthorizedException,
} from '@nestjs/common';
import { Request } from 'express';
import * as jwt from 'jsonwebtoken';

/**
 * JWT Authentication Guard
 *
 * Purpose:
 * - Validates JWT tokens from Authorization header
 * - Extracts user information from valid tokens
 * - Attaches user data to request object for controller access
 * - Throws 401 Unauthorized for invalid/missing tokens
 *
 * Token Format: "Bearer <jwt-token>"
 * Extracted User: { id: string, email: string, iat: number, exp: number }
 *
 * Usage:
 * - Apply to protected routes via @UseGuards(JwtAuthGuard)
 * - Access user data in controllers via @User() decorator
 */
export interface JwtPayload {
  id: string;
  email: string;
  iat: number;
  exp: number;
}

@Injectable()
export class JwtAuthGuard implements CanActivate {
  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<Request>();
    const token = this.extractTokenFromHeader(request);

    if (!token) {
      throw new UnauthorizedException({
        message: 'Access token is required',
        error: 'Unauthorized',
        statusCode: 401,
      });
    }

    try {
      // Verify JWT token with secret from environment
      const payload = jwt.verify(
        token,
        process.env.JWT_SECRET || 'fallback-secret-for-tests',
      ) as JwtPayload;

      // Attach user data to request for controller access
      request.user = payload;
      return true;
    } catch (error) {
      // Handle various JWT errors with specific messages
      const errorMessage = this.getJwtErrorMessage(error);
      throw new UnauthorizedException({
        message: errorMessage,
        error: 'Unauthorized',
        statusCode: 401,
      });
    }
  }

  /**
   * Extract Bearer token from Authorization header
   */
  private extractTokenFromHeader(request: Request): string | undefined {
    const authHeader = request.headers.authorization;
    if (!authHeader) return undefined;

    const [type, token] = authHeader.split(' ');
    return type === 'Bearer' ? token : undefined;
  }

  /**
   * Provide user-friendly error messages for JWT errors
   */
  private getJwtErrorMessage(error: any): string {
    if (error.name === 'TokenExpiredError') {
      return 'Access token has expired';
    }
    if (error.name === 'JsonWebTokenError') {
      return 'Invalid access token';
    }
    if (error.name === 'NotBeforeError') {
      return 'Access token not yet valid';
    }
    return 'Authentication failed';
  }
}

// Extend Express Request interface to include user property
declare global {
  namespace Express {
    interface Request {
      user?: JwtPayload;
    }
  }
}