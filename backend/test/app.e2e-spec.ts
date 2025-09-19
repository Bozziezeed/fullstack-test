import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import * as request from 'supertest';
import { AppModule } from './../src/app.module';
import { RequestIdMiddleware } from '../src/common/middleware/request-id.middleware';
import { LoggingInterceptor } from '../src/common/interceptors/logging.interceptor';
import { HttpExceptionFilter } from '../src/common/filters/http-exception.filter';

describe('AppController (e2e)', () => {
  let app: INestApplication;

  beforeEach(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();

    // Enable CORS with credentials and custom headers
    app.enableCors({
      origin: true, // Allow all origins in development
      credentials: true,
      exposedHeaders: ['x-request-id'], // Expose request ID header to frontend
      methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS', 'PATCH'],
      allowedHeaders: ['Content-Type', 'Authorization', 'x-request-id'],
      preflightContinue: false,
      optionsSuccessStatus: 204,
    });

    // Global validation pipe with transformation and whitelist
    app.useGlobalPipes(
      new ValidationPipe({
        transform: true, // Transform payloads to DTO instances
        whitelist: true, // Strip properties that do not have decorators
        forbidNonWhitelisted: true, // Throw error for non-whitelisted properties
      }),
    );

    // Global exception filter for consistent error responses
    app.useGlobalFilters(new HttpExceptionFilter());

    // Global request ID middleware - must be applied before interceptors
    app.use(new RequestIdMiddleware().use);

    // Global logging interceptor for request/response logging
    app.useGlobalInterceptors(new LoggingInterceptor());

    await app.init();
  });

  afterEach(async () => {
    await app.close();
  });

  it('should have CORS enabled with proper headers', async () => {
    const response = await request(app.getHttpServer())
      .options('/auth/login')
      .set('Origin', 'http://localhost:5173')
      .set('Access-Control-Request-Method', 'POST')
      .expect(204);

    expect(response.headers['access-control-allow-origin']).toBe('http://localhost:5173');
  });

  it('should expose x-request-id header', async () => {
    const response = await request(app.getHttpServer())
      .get('/demo/echo')
      .expect(200);

    expect(response.headers['x-request-id']).toBeDefined();
  });

  it('should handle 404 for non-existent routes', async () => {
    const response = await request(app.getHttpServer())
      .get('/non-existent-route')
      .expect(404);

    expect(response.body).toMatchObject({
      statusCode: 404,
      message: expect.any(String),
      error: 'Not Found',
      timestamp: expect.any(String),
      path: '/non-existent-route',
      requestId: expect.any(String),
    });
  });
});