import {
  Controller,
  Post,
  Get,
  Body,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiBody,
} from '@nestjs/swagger';
import { AuthService, LoginRequest, LoginResponse } from './auth.service';
import { JwtAuthGuard, JwtPayload } from '../common/guards/jwt-auth.guard';
import { User } from '../common/decorators/user.decorator';

/**
 * Authentication Controller
 *
 * Purpose:
 * - Provides login endpoint for JWT token generation
 * - Offers protected profile endpoint for user information
 * - Demonstrates JWT authentication flow
 * - Includes comprehensive Swagger documentation
 *
 * Endpoints:
 * - POST /auth/login - Authenticate and get token
 * - GET /auth/profile - Get current user profile (protected)
 */

// DTO classes for Swagger documentation
export class LoginDto {
  email: string;
  password: string;
}

export class LoginResponseDto {
  accessToken: string;
}

export class ProfileResponseDto {
  id: string;
  email: string;
}

@ApiTags('Authentication')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  /**
   * User login endpoint
   *
   * Authenticates user credentials and returns a JWT access token.
   * Token expires in 1 hour and should be included in Authorization header
   * for protected endpoints.
   *
   * @param loginRequest User credentials
   * @returns JWT access token
   */
  @Post('login')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'User login',
    description: 'Authenticate user credentials and receive JWT access token',
  })
  @ApiBody({
    type: LoginDto,
    description: 'User login credentials',
    examples: {
      admin: {
        summary: 'Admin user',
        description: 'Login as admin user',
        value: {
          email: 'admin@example.com',
          password: 'admin123',
        },
      },
      user: {
        summary: 'Regular user',
        description: 'Login as regular user',
        value: {
          email: 'user@example.com',
          password: 'user123',
        },
      },
    },
  })
  @ApiResponse({
    status: 200,
    description: 'Login successful, returns JWT token',
    type: LoginResponseDto,
    example: {
      accessToken: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...',
    },
  })
  @ApiResponse({
    status: 401,
    description: 'Invalid credentials',
    example: {
      statusCode: 401,
      message: 'Invalid email or password',
      error: 'Unauthorized',
      timestamp: '2024-01-01T12:00:00.000Z',
      path: '/auth/login',
      requestId: 'req-123',
    },
  })
  async login(@Body() loginRequest: LoginRequest): Promise<LoginResponse> {
    return this.authService.login(loginRequest);
  }

  /**
   * Get current user profile
   *
   * Returns the authenticated user's profile information.
   * Requires valid JWT token in Authorization header.
   *
   * @param user Current authenticated user from JWT token
   * @returns User profile information
   */
  @Get('profile')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({
    summary: 'Get user profile',
    description: 'Get current authenticated user profile information',
  })
  @ApiResponse({
    status: 200,
    description: 'User profile retrieved successfully',
    type: ProfileResponseDto,
    example: {
      id: '1',
      email: 'admin@example.com',
    },
  })
  @ApiResponse({
    status: 401,
    description: 'Invalid or missing JWT token',
    example: {
      statusCode: 401,
      message: 'Access token is required',
      error: 'Unauthorized',
      timestamp: '2024-01-01T12:00:00.000Z',
      path: '/auth/profile',
      requestId: 'req-124',
    },
  })
  async getProfile(@User() user: JwtPayload): Promise<ProfileResponseDto> {
    // User is automatically injected by JwtAuthGuard and User decorator
    return {
      id: user.id,
      email: user.email,
    };
  }
}