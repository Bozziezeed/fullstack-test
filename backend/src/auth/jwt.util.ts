import * as jwt from 'jsonwebtoken';

/**
 * JWT Utility Functions
 *
 * Purpose:
 * - Centralizes JWT token generation and verification logic
 * - Provides consistent token configuration (1-hour expiry)
 * - Handles JWT secret management with fallback for testing
 * - Type-safe JWT payload interface
 *
 * Security Considerations:
 * - Uses HS256 algorithm (HMAC with SHA-256)
 * - 1-hour token expiry for security vs usability balance
 * - Secret should be strong and environment-specific
 * - Fallback secret only for testing environments
 */

export interface JwtPayload {
  id: string;
  email: string;
  iat?: number; // Issued at (automatically added by JWT)
  exp?: number; // Expiry (automatically added by JWT)
}

/**
 * Generate a signed JWT token with 1-hour expiry
 *
 * @param payload User data to include in token
 * @returns Signed JWT string
 *
 * Example:
 * const token = signJwtToken({ id: '1', email: 'user@example.com' });
 */
export function signJwtToken(payload: Omit<JwtPayload, 'iat' | 'exp'>): string {
  const secret = process.env.JWT_SECRET || 'fallback-secret-for-tests';

  return jwt.sign(payload, secret, {
    algorithm: 'HS256',
    expiresIn: '1h', // Token expires in 1 hour
  });
}

/**
 * Verify and decode a JWT token
 *
 * @param token JWT string to verify
 * @returns Decoded payload if valid
 * @throws Error if token is invalid, expired, or malformed
 *
 * Example:
 * try {
 *   const payload = verifyJwtToken(token);
 *   console.log('User:', payload.email);
 * } catch (error) {
 *   console.error('Invalid token:', error.message);
 * }
 */
export function verifyJwtToken(token: string): JwtPayload {
  const secret = process.env.JWT_SECRET || 'fallback-secret-for-tests';

  return jwt.verify(token, secret) as JwtPayload;
}

/**
 * Decode JWT token without verification (for debugging)
 *
 * @param token JWT string to decode
 * @returns Decoded payload or null if malformed
 *
 * Warning: This function does not verify the token signature!
 * Only use for debugging or extracting non-sensitive information.
 */
export function decodeJwtToken(token: string): JwtPayload | null {
  try {
    return jwt.decode(token) as JwtPayload;
  } catch {
    return null;
  }
}