import { Test, TestingModule } from '@nestjs/testing';
import { UnauthorizedException } from '@nestjs/common';
import { AuthService } from '../auth.service';

// Mock JWT utilities
jest.mock('../jwt.util', () => ({
  signJwtToken: jest.fn((payload) => `mock-jwt-token-${payload.id}`),
  verifyJwtToken: jest.fn(),
}));

describe('AuthService', () => {
  let service: AuthService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [AuthService],
    }).compile();

    service = module.get<AuthService>(AuthService);
    jest.clearAllMocks();
  });

  describe('login', () => {
    it('should return JWT token for valid credentials', async () => {
      const loginRequest = {
        email: 'admin@example.com',
        password: 'admin123',
      };

      const result = await service.login(loginRequest);

      expect(result).toEqual({
        accessToken: 'mock-jwt-token-1',
      });
    });

    it('should return JWT token for valid credentials (case-insensitive email)', async () => {
      const loginRequest = {
        email: 'ADMIN@EXAMPLE.COM',
        password: 'admin123',
      };

      const result = await service.login(loginRequest);

      expect(result).toEqual({
        accessToken: 'mock-jwt-token-1',
      });
    });

    it('should throw UnauthorizedException for invalid email', async () => {
      const loginRequest = {
        email: 'nonexistent@example.com',
        password: 'admin123',
      };

      await expect(service.login(loginRequest)).rejects.toThrow(
        new UnauthorizedException({
          message: 'Invalid email or password',
          error: 'Unauthorized',
          statusCode: 401,
        }),
      );
    });

    it('should throw UnauthorizedException for invalid password', async () => {
      const loginRequest = {
        email: 'admin@example.com',
        password: 'wrongpassword',
      };

      await expect(service.login(loginRequest)).rejects.toThrow(
        new UnauthorizedException({
          message: 'Invalid email or password',
          error: 'Unauthorized',
          statusCode: 401,
        }),
      );
    });

    it('should throw UnauthorizedException for empty credentials', async () => {
      const loginRequest = {
        email: '',
        password: '',
      };

      await expect(service.login(loginRequest)).rejects.toThrow(UnauthorizedException);
    });
  });

  describe('findUserById', () => {
    it('should return user without password for valid ID', async () => {
      const result = await service.findUserById('1');

      expect(result).toEqual({
        id: '1',
        email: 'admin@example.com',
      });
    });

    it('should throw UnauthorizedException for invalid ID', async () => {
      await expect(service.findUserById('999')).rejects.toThrow(
        new UnauthorizedException({
          message: 'User not found',
          error: 'Unauthorized',
          statusCode: 401,
        }),
      );
    });

    it('should throw UnauthorizedException for empty ID', async () => {
      await expect(service.findUserById('')).rejects.toThrow(UnauthorizedException);
    });
  });

  describe('getMockUsers', () => {
    it('should return all users without passwords', () => {
      const result = service.getMockUsers();

      expect(result).toHaveLength(3);
      expect(result[0]).toEqual({
        id: '1',
        email: 'admin@example.com',
      });
      expect(result[1]).toEqual({
        id: '2',
        email: 'user@example.com',
      });
      expect(result[2]).toEqual({
        id: '3',
        email: 'test@example.com',
      });

      // Ensure no passwords are included
      result.forEach(user => {
        expect(user).not.toHaveProperty('password');
      });
    });
  });
});