import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { JwtPayload } from '../guards/jwt-auth.guard';

/**
 * User Parameter Decorator
 *
 * Purpose:
 * - Extracts authenticated user data from request object
 * - Simplifies access to user information in protected controllers
 * - Provides type-safe access to JWT payload
 * - Works in conjunction with JwtAuthGuard
 *
 * Usage:
 * - @User() user: JwtPayload - Full user object
 * - @User('id') userId: string - Specific property
 * - @User('email') email: string - User email
 *
 * Prerequisites:
 * - Route must be protected with JwtAuthGuard
 * - Valid JWT token must be provided in Authorization header
 *
 * Example:
 * @Get('profile')
 * @UseGuards(JwtAuthGuard)
 * getProfile(@User() user: JwtPayload) {
 *   return { id: user.id, email: user.email };
 * }
 */
export const User = createParamDecorator(
  (data: keyof JwtPayload | undefined, ctx: ExecutionContext) => {
    const request = ctx.switchToHttp().getRequest();
    const user = request.user as JwtPayload;

    // Return specific property if requested, otherwise return full user object
    return data ? user?.[data] : user;
  },
);