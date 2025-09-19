import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import * as request from 'supertest';
import { AppModule } from '../src/app.module';
import { RequestIdMiddleware } from '../src/common/middleware/request-id.middleware';
import { LoggingInterceptor } from '../src/common/interceptors/logging.interceptor';
import { HttpExceptionFilter } from '../src/common/filters/http-exception.filter';

describe('Authentication (e2e)', () => {
  let app: INestApplication;

  beforeEach(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();

    // Apply same middleware and interceptors as main.ts
    app.useGlobalPipes(new ValidationPipe({
      transform: true,
      whitelist: true,
      forbidNonWhitelisted: true,
    }));

    app.useGlobalFilters(new HttpExceptionFilter());
    app.use(new RequestIdMiddleware().use);
    app.useGlobalInterceptors(new LoggingInterceptor());

    await app.init();
  });

  afterEach(async () => {
    await app.close();
  });

  describe('POST /auth/login', () => {
    it('should login with valid credentials', async () => {
      const response = await request(app.getHttpServer())
        .post('/auth/login')
        .send({
          email: 'admin@example.com',
          password: 'admin123',
        })
        .expect(200);

      expect(response.body).toMatchObject({
        accessToken: expect.stringMatching(/^.+\..+\..+$/), // JWT format
      });

      // Verify response headers
      expect(response.headers['x-request-id']).toBeDefined();
    });

    it('should login with case-insensitive email', async () => {
      const response = await request(app.getHttpServer())
        .post('/auth/login')
        .send({
          email: 'ADMIN@EXAMPLE.COM',
          password: 'admin123',
        })
        .expect(200);

      expect(response.body).toHaveProperty('accessToken');
    });

    it('should reject invalid email', async () => {
      const response = await request(app.getHttpServer())
        .post('/auth/login')
        .send({
          email: 'nonexistent@example.com',
          password: 'admin123',
        })
        .expect(401);

      expect(response.body).toMatchObject({
        statusCode: 401,
        message: 'Invalid email or password',
        error: 'Unauthorized',
        timestamp: expect.any(String),
        path: '/auth/login',
        requestId: expect.any(String),
      });
    });

    it('should reject invalid password', async () => {
      const response = await request(app.getHttpServer())
        .post('/auth/login')
        .send({
          email: 'admin@example.com',
          password: 'wrongpassword',
        })
        .expect(401);

      expect(response.body).toMatchObject({
        statusCode: 401,
        message: 'Invalid email or password',
        error: 'Unauthorized',
      });
    });

    it('should reject empty credentials', async () => {
      const response = await request(app.getHttpServer())
        .post('/auth/login')
        .send({})
        .expect(401);

      expect(response.body.statusCode).toBe(401);
    });

    it('should validate request body schema', async () => {
      const response = await request(app.getHttpServer())
        .post('/auth/login')
        .send({
          email: 'admin@example.com',
          password: 'admin123',
          extraField: 'should be stripped',
        })
        .expect(200);

      expect(response.body).toHaveProperty('accessToken');
      // Extra field should be stripped by validation pipe
    });
  });

  describe('GET /auth/profile', () => {
    let validToken: string;

    beforeEach(async () => {
      // Get valid token for protected route tests
      const loginResponse = await request(app.getHttpServer())
        .post('/auth/login')
        .send({
          email: 'user@example.com',
          password: 'user123',
        });

      validToken = loginResponse.body.accessToken;
    });

    it('should return user profile with valid token', async () => {
      const response = await request(app.getHttpServer())
        .get('/auth/profile')
        .set('Authorization', `Bearer ${validToken}`)
        .expect(200);

      expect(response.body).toMatchObject({
        id: expect.any(String),
        email: 'user@example.com',
      });

      expect(response.headers['x-request-id']).toBeDefined();
    });

    it('should reject request without token', async () => {
      const response = await request(app.getHttpServer())
        .get('/auth/profile')
        .expect(401);

      expect(response.body).toMatchObject({
        statusCode: 401,
        message: 'Access token is required',
        error: 'Unauthorized',
      });
    });

    it('should reject invalid token format', async () => {
      const response = await request(app.getHttpServer())
        .get('/auth/profile')
        .set('Authorization', 'InvalidToken')
        .expect(401);

      expect(response.body).toMatchObject({
        statusCode: 401,
        message: 'Access token is required',
        error: 'Unauthorized',
      });
    });

    it('should reject malformed JWT token', async () => {
      const response = await request(app.getHttpServer())
        .get('/auth/profile')
        .set('Authorization', 'Bearer invalid.jwt.token')
        .expect(401);

      expect(response.body).toMatchObject({
        statusCode: 401,
        message: 'Invalid access token',
        error: 'Unauthorized',
      });
    });

    it('should reject token with wrong secret', async () => {
      // Create a token with wrong secret (this would fail in JWT verification)
      const response = await request(app.getHttpServer())
        .get('/auth/profile')
        .set('Authorization', 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkpvaG4gRG9lIiwiaWF0IjoxNTE2MjM5MDIyfQ.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c')
        .expect(401);

      expect(response.body.statusCode).toBe(401);
    });

    it('should handle multiple concurrent requests with same token', async () => {
      // Reduced concurrency to avoid ECONNRESET issues in test environment
      const requests = Array(3).fill(null).map(() =>
        request(app.getHttpServer())
          .get('/auth/profile')
          .set('Authorization', `Bearer ${validToken}`)
          .timeout(5000) // Add timeout to handle connection issues
      );

      const responses = await Promise.all(requests);

      responses.forEach(response => {
        expect(response.status).toBe(200);
        expect(response.body.email).toBe('user@example.com');
        expect(response.headers['x-request-id']).toBeDefined();
      });
    });
  });

  describe('Request ID correlation', () => {
    it('should maintain request ID correlation across auth endpoints', async () => {
      const customRequestId = 'test-request-123';

      const response = await request(app.getHttpServer())
        .post('/auth/login')
        .set('x-request-id', customRequestId)
        .send({
          email: 'admin@example.com',
          password: 'admin123',
        })
        .expect(200);

      expect(response.headers['x-request-id']).toBe(customRequestId);
    });

    it('should generate request ID if not provided', async () => {
      const response = await request(app.getHttpServer())
        .post('/auth/login')
        .send({
          email: 'admin@example.com',
          password: 'admin123',
        })
        .expect(200);

      expect(response.headers['x-request-id']).toBeDefined();
      expect(response.headers['x-request-id']).toMatch(/^[0-9a-f-]{36}$/); // UUID format
    });
  });

  describe('Full authentication flow', () => {
    it('should complete full login -> profile -> logout simulation', async () => {
      // Step 1: Login
      const loginResponse = await request(app.getHttpServer())
        .post('/auth/login')
        .send({
          email: 'test@example.com',
          password: 'test123',
        })
        .expect(200);

      const { accessToken } = loginResponse.body;
      expect(accessToken).toBeDefined();

      // Step 2: Access protected profile
      const profileResponse = await request(app.getHttpServer())
        .get('/auth/profile')
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      expect(profileResponse.body).toMatchObject({
        id: expect.any(String),
        email: 'test@example.com',
      });

      // Step 3: Verify token works multiple times
      const secondProfileResponse = await request(app.getHttpServer())
        .get('/auth/profile')
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      expect(secondProfileResponse.body).toEqual(profileResponse.body);
    });
  });
});