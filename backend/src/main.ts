import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module';
import { RequestIdMiddleware } from './common/middleware/request-id.middleware';
import { LoggingInterceptor } from './common/interceptors/logging.interceptor';
import { HttpExceptionFilter } from './common/filters/http-exception.filter';

/**
 * Bootstrap the NestJS application
 * Sets up CORS, validation, Swagger documentation, and global middleware
 */
async function bootstrap() {
  const app = await NestFactory.create(AppModule);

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

  // Swagger API documentation setup
  const config = new DocumentBuilder()
    .setTitle('Fullstack Test API')
    .setDescription('Production-ready API with JWT auth, caching, and article management')
    .setVersion('1.0')
    .addBearerAuth(
      {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
        name: 'JWT',
        description: 'Enter JWT token',
        in: 'header',
      },
      'JWT-auth',
    )
    .addApiKey(
      {
        type: 'apiKey',
        name: 'x-request-id',
        in: 'header',
        description: 'Optional request ID for tracking',
      },
      'request-id',
    )
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('docs', app, document, {
    swaggerOptions: {
      persistAuthorization: true, // Keep auth token in Swagger UI
    },
  });

  const port = process.env.PORT || 3000;
  await app.listen(port);

  console.log(`🚀 Backend server running on: http://localhost:${port}`);
  console.log(`📚 API Documentation: http://localhost:${port}/docs`);
}

bootstrap().catch((error) => {
  console.error('❌ Failed to start backend server:', error);
  process.exit(1);
});