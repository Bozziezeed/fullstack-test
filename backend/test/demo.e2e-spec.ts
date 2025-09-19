import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import * as request from 'supertest';
import { AppModule } from '../src/app.module';
import { RequestIdMiddleware } from '../src/common/middleware/request-id.middleware';
import { LoggingInterceptor } from '../src/common/interceptors/logging.interceptor';
import { HttpExceptionFilter } from '../src/common/filters/http-exception.filter';

describe('Demo Endpoints (e2e)', () => {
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

  describe('GET /demo/echo', () => {
    it('should echo query parameter and return request ID', async () => {
      const response = await request(app.getHttpServer())
        .get('/demo/echo?x=hello')
        .expect(200);

      expect(response.body).toMatchObject({
        requestId: expect.any(String),
        x: 'hello',
      });

      // Verify request ID is returned in both body and headers
      expect(response.headers['x-request-id']).toBe(response.body.requestId);
    });

    it('should handle empty query parameter', async () => {
      const response = await request(app.getHttpServer())
        .get('/demo/echo')
        .expect(200);

      expect(response.body).toMatchObject({
        requestId: expect.any(String),
        x: '',
      });
    });

    it('should use custom request ID if provided', async () => {
      const customRequestId = 'custom-test-id-123';

      const response = await request(app.getHttpServer())
        .get('/demo/echo?x=test')
        .set('x-request-id', customRequestId)
        .expect(200);

      expect(response.body.requestId).toBe(customRequestId);
      expect(response.headers['x-request-id']).toBe(customRequestId);
    });

    it('should generate UUID request ID if not provided', async () => {
      const response = await request(app.getHttpServer())
        .get('/demo/echo?x=test')
        .expect(200);

      // Verify UUID v4 format
      expect(response.body.requestId).toMatch(/^[0-9a-f-]{36}$/);
      expect(response.headers['x-request-id']).toMatch(/^[0-9a-f-]{36}$/);
    });
  });

  describe('GET /demo/error', () => {
    it('should return 500 error with request correlation', async () => {
      const customRequestId = 'error-test-id';

      const response = await request(app.getHttpServer())
        .get('/demo/error')
        .set('x-request-id', customRequestId)
        .expect(500);

      expect(response.body).toMatchObject({
        statusCode: 500,
        message: expect.stringContaining('deliberate error'),
        error: expect.any(String),
        timestamp: expect.any(String),
        path: '/demo/error',
        requestId: customRequestId,
      });

      // Verify timestamp is valid ISO string
      expect(new Date(response.body.timestamp).toISOString()).toBe(response.body.timestamp);
    });

    it('should preserve request ID correlation in error responses', async () => {
      const response = await request(app.getHttpServer())
        .get('/demo/error')
        .expect(500);

      expect(response.body.requestId).toBeDefined();
      expect(response.headers['x-request-id']).toBe(response.body.requestId);
    });
  });

  describe('GET /demo/random', () => {
    beforeEach(() => {
      // Clear cache before each test to ensure predictable behavior
      // This would require exposing a test endpoint or using a test-specific method
    });

    it('should return random value with hit tracking', async () => {
      const response = await request(app.getHttpServer())
        .get('/demo/random?q=test')
        .expect(200);

      expect(response.body).toMatchObject({
        q: 'test',
        value: expect.any(Number),
        hits: expect.any(Number),
      });

      expect(response.body.value).toBeGreaterThanOrEqual(0);
      expect(response.body.value).toBeLessThan(1000000);
      expect(response.body.hits).toBeGreaterThan(0);
    });

    it('should use default query parameter', async () => {
      const response = await request(app.getHttpServer())
        .get('/demo/random')
        .expect(200);

      expect(response.body.q).toBe('default');
    });

    it('should return same value for same query within TTL', async () => {
      const query = `cache-test-${Date.now()}`;

      // First request
      const response1 = await request(app.getHttpServer())
        .get(`/demo/random?q=${query}`)
        .expect(200);

      // Second request immediately after
      const response2 = await request(app.getHttpServer())
        .get(`/demo/random?q=${query}`)
        .expect(200);

      // Should return same value and hits count
      expect(response2.body.value).toBe(response1.body.value);
      expect(response2.body.hits).toBe(response1.body.hits);
      expect(response2.body.q).toBe(query);
    });

    it('should generate different values for different queries', async () => {
      const query1 = `test1-${Date.now()}`;
      const query2 = `test2-${Date.now()}`;

      const response1 = await request(app.getHttpServer())
        .get(`/demo/random?q=${query1}`)
        .expect(200);

      const response2 = await request(app.getHttpServer())
        .get(`/demo/random?q=${query2}`)
        .expect(200);

      expect(response1.body.value).not.toBe(response2.body.value);
      expect(response1.body.q).toBe(query1);
      expect(response2.body.q).toBe(query2);
    });
  });

  describe('GET /demo/items', () => {
    it('should return paginated items with default parameters', async () => {
      const response = await request(app.getHttpServer())
        .get('/demo/items')
        .expect(200);

      expect(response.body).toMatchObject({
        total: expect.any(Number),
        items: expect.any(Array),
        offset: 0,
        limit: 20,
        hasMore: expect.any(Boolean),
      });

      expect(response.body.total).toBe(30); // 30 static items
      expect(response.body.items.length).toBeLessThanOrEqual(20);

      // Verify item structure
      if (response.body.items.length > 0) {
        expect(response.body.items[0]).toMatchObject({
          id: expect.any(Number),
          title: expect.any(String),
          description: expect.any(String),
          createdAt: expect.any(String),
        });
      }
    });

    it('should respect pagination parameters', async () => {
      const response = await request(app.getHttpServer())
        .get('/demo/items?offset=5&limit=10')
        .expect(200);

      expect(response.body).toMatchObject({
        offset: 5,
        limit: 10,
        items: expect.any(Array),
      });

      expect(response.body.items.length).toBeLessThanOrEqual(10);
    });

    it('should filter items by search query', async () => {
      const response = await request(app.getHttpServer())
        .get('/demo/items?q=Item')
        .expect(200);

      expect(response.body.total).toBeGreaterThan(0);

      // All returned items should match the search query
      response.body.items.forEach((item: any) => {
        const matchesTitle = item.title.toLowerCase().includes('item');
        const matchesDescription = item.description.toLowerCase().includes('item');
        expect(matchesTitle || matchesDescription).toBe(true);
      });
    });

    it('should return empty results for non-matching search', async () => {
      const response = await request(app.getHttpServer())
        .get('/demo/items?q=nonexistentkeyword12345')
        .expect(200);

      expect(response.body).toMatchObject({
        total: 0,
        items: [],
        hasMore: false,
      });
    });

    it('should validate pagination bounds', async () => {
      const testCases = [
        { query: 'offset=-1', expectedStatus: 400 },
        { query: 'limit=0', expectedStatus: 400 },
        { query: 'offset=1001', expectedStatus: 400 },
        { query: 'limit=51', expectedStatus: 400 },
      ];

      for (const testCase of testCases) {
        const response = await request(app.getHttpServer())
          .get(`/demo/items?${testCase.query}`)
          .expect(testCase.expectedStatus);

        expect(response.body).toMatchObject({
          statusCode: testCase.expectedStatus,
          message: expect.any(Array),
          error: 'Bad Request',
        });
      }
    });

    it('should handle non-numeric pagination parameters', async () => {
      const response = await request(app.getHttpServer())
        .get('/demo/items?offset=abc&limit=xyz')
        .expect(400);

      expect(response.body.statusCode).toBe(400);
      expect(response.body.message).toEqual(expect.arrayContaining([
        expect.stringContaining('must be an integer'),
      ]));
    });

    it('should maintain stable sorting by ID', async () => {
      const response = await request(app.getHttpServer())
        .get('/demo/items?limit=10')
        .expect(200);

      if (response.body.items.length > 1) {
        for (let i = 0; i < response.body.items.length - 1; i++) {
          expect(response.body.items[i].id).toBeLessThan(response.body.items[i + 1].id);
        }
      }
    });
  });

  describe('POST /payments', () => {
    const validPaymentRequest = {
      amount: 1000,
      currency: 'USD',
      description: 'Test payment',
    };

    it('should create payment with idempotency key', async () => {
      const idempotencyKey = `test-payment-${Date.now()}`;

      const response = await request(app.getHttpServer())
        .post('/payments')
        .set('idempotency-key', idempotencyKey)
        .send(validPaymentRequest)
        .expect(200);

      expect(response.body).toMatchObject({
        paymentId: expect.stringMatching(/^pay_[a-z0-9]{16}$/),
        amount: 1000,
        currency: 'USD',
        status: expect.stringMatching(/^(pending|completed|failed)$/),
        description: 'Test payment',
        createdAt: expect.any(String),
      });

      // Verify ISO date format
      expect(new Date(response.body.createdAt).toISOString()).toBe(response.body.createdAt);
    });

    it('should return identical response for duplicate idempotency key', async () => {
      const idempotencyKey = `duplicate-test-${Date.now()}`;

      // First request
      const response1 = await request(app.getHttpServer())
        .post('/payments')
        .set('idempotency-key', idempotencyKey)
        .send(validPaymentRequest)
        .expect(200);

      // Second request with same key
      const response2 = await request(app.getHttpServer())
        .post('/payments')
        .set('idempotency-key', idempotencyKey)
        .send(validPaymentRequest)
        .expect(200);

      // Responses should be identical
      expect(response2.body).toEqual(response1.body);
    });

    it('should reject request without idempotency key', async () => {
      const response = await request(app.getHttpServer())
        .post('/payments')
        .send(validPaymentRequest)
        .expect(400);

      expect(response.body).toMatchObject({
        statusCode: 400,
        message: 'Idempotency-Key header is required',
        error: 'Bad Request',
      });
    });

    it('should reject same key with different request data', async () => {
      const idempotencyKey = `conflict-test-${Date.now()}`;

      // First request
      await request(app.getHttpServer())
        .post('/payments')
        .set('idempotency-key', idempotencyKey)
        .send(validPaymentRequest)
        .expect(200);

      // Second request with different amount
      const response = await request(app.getHttpServer())
        .post('/payments')
        .set('idempotency-key', idempotencyKey)
        .send({ ...validPaymentRequest, amount: 2000 })
        .expect(409);

      expect(response.body).toMatchObject({
        statusCode: 409,
        message: 'Idempotency key already used with different request data',
        error: 'IdempotencyKeyConflict',
      });
    });

    it('should handle minimal payment request', async () => {
      const idempotencyKey = `minimal-test-${Date.now()}`;

      const response = await request(app.getHttpServer())
        .post('/payments')
        .set('idempotency-key', idempotencyKey)
        .send({ amount: 500 })
        .expect(200);

      expect(response.body).toMatchObject({
        amount: 500,
        currency: 'USD', // Default currency
        paymentId: expect.any(String),
      });
    });

    it('should validate payment amount', async () => {
      const testCases = [
        { amount: 0, description: 'zero amount' },
        { amount: -100, description: 'negative amount' },
      ];

      for (const testCase of testCases) {
        const response = await request(app.getHttpServer())
          .post('/payments')
          .set('idempotency-key', `invalid-${Date.now()}-${testCase.amount}`)
          .send({ amount: testCase.amount })
          .expect(400);

        expect(response.body).toMatchObject({
          statusCode: 400,
          message: 'Payment amount must be greater than 0',
          error: 'Bad Request',
        });
      }
    });

    it('should handle custom currency', async () => {
      const idempotencyKey = `currency-test-${Date.now()}`;

      const response = await request(app.getHttpServer())
        .post('/payments')
        .set('idempotency-key', idempotencyKey)
        .send({
          amount: 1000,
          currency: 'EUR',
          description: 'Euro payment',
        })
        .expect(200);

      expect(response.body.currency).toBe('EUR');
    });

    it('should strip unknown fields from request', async () => {
      const idempotencyKey = `strip-test-${Date.now()}`;

      const response = await request(app.getHttpServer())
        .post('/payments')
        .set('idempotency-key', idempotencyKey)
        .send({
          amount: 1000,
          unknownField: 'should be ignored',
          anotherField: 12345,
        })
        .expect(200);

      // Should succeed despite unknown fields (validation pipe strips them)
      expect(response.body.amount).toBe(1000);
    });
  });

  describe('Error handling and correlation', () => {
    it('should maintain request ID correlation across all endpoints', async () => {
      const customRequestId = 'correlation-test-123';
      const endpoints = [
        { method: 'get', path: '/demo/echo' },
        { method: 'get', path: '/demo/random' },
        { method: 'get', path: '/demo/items' },
      ];

      for (const endpoint of endpoints) {
        const response = await request(app.getHttpServer())
          [endpoint.method as 'get' | 'post' | 'put' | 'delete'](endpoint.path)
          .set('x-request-id', customRequestId)
          .expect(200);

        expect(response.headers['x-request-id']).toBe(customRequestId);
      }
    });

    it('should handle malformed request bodies gracefully', async () => {
      const response = await request(app.getHttpServer())
        .post('/payments')
        .set('idempotency-key', 'malformed-test')
        .set('content-type', 'application/json')
        .send('{ invalid json }')
        .expect(400);

      expect(response.body.statusCode).toBe(400);
    });
  });
});