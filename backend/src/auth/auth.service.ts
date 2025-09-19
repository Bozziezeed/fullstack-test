import { Injectable, UnauthorizedException } from '@nestjs/common';
import { signJwtToken } from './jwt.util';

/**
 * Authentication Service
 *
 * Purpose:
 * - Handles user authentication logic
 * - Manages in-memory user store for demonstration
 * - Generates JWT tokens for valid credentials
 * - Validates login credentials against mock data
 *
 * Security Notes:
 * - In production, passwords should be hashed (bcrypt, argon2)
 * - User data should come from a secure database
 * - Consider implementing rate limiting for login attempts
 * - Current implementation is for demonstration purposes only
 */

export interface User {
  id: string;
  email: string;
  password: string; // In production, this would be hashed
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  accessToken: string;
}

@Injectable()
export class AuthService {
  // Mock user database - in production, use a real database
  private readonly users: User[] = [
    {
      id: '1',
      email: 'admin@example.com',
      password: 'admin123', // In production, hash this password
    },
    {
      id: '2',
      email: 'user@example.com',
      password: 'user123',
    },
    {
      id: '3',
      email: 'test@example.com',
      password: 'test123',
    },
  ];

  /**
   * Authenticate user credentials and generate JWT token
   *
   * @param loginRequest User credentials
   * @returns JWT access token
   * @throws UnauthorizedException for invalid credentials
   *
   * Flow:
   * 1. Find user by email
   * 2. Verify password (plain text comparison for demo)
   * 3. Generate JWT token with user data
   * 4. Return token for client storage
   */
  async login(loginRequest: LoginRequest): Promise<LoginResponse> {
    const { email, password } = loginRequest;

    // Find user by email (case-insensitive)
    const user = this.users.find(
      u => u.email.toLowerCase() === email?.toLowerCase(),
    );

    // Verify user exists and password matches
    if (!user || user.password !== password) {
      throw new UnauthorizedException({
        message: 'Invalid email or password',
        error: 'Unauthorized',
        statusCode: 401,
      });
    }

    // Generate JWT token with user information
    const accessToken = signJwtToken({
      id: user.id,
      email: user.email,
    });

    return { accessToken };
  }

  /**
   * Find user by ID (for profile lookup)
   *
   * @param id User ID from JWT token
   * @returns User without password
   * @throws UnauthorizedException if user not found
   */
  async findUserById(id: string): Promise<Omit<User, 'password'>> {
    const user = this.users.find(u => u.id === id);

    if (!user) {
      throw new UnauthorizedException({
        message: 'User not found',
        error: 'Unauthorized',
        statusCode: 401,
      });
    }

    // Return user data without password
    const { password, ...userWithoutPassword } = user;
    return userWithoutPassword;
  }

  /**
   * Get all available mock users (for testing purposes)
   * Passwords are excluded from the response
   */
  getMockUsers(): Omit<User, 'password'>[] {
    return this.users.map(({ password, ...user }) => user);
  }
}