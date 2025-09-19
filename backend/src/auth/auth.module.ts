import { Module } from '@nestjs/common';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';

/**
 * Authentication Module
 *
 * Purpose:
 * - Provides JWT-based authentication functionality
 * - Handles user login and token generation
 * - Manages protected profile endpoints
 * - Maintains in-memory user store for demonstration
 *
 * Exports:
 * - AuthService for other modules that need authentication
 * - Provides login and profile endpoints via AuthController
 */
@Module({
  controllers: [AuthController],
  providers: [AuthService],
  exports: [AuthService], // Export for use in other modules
})
export class AuthModule {}