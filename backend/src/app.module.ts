import { Module } from '@nestjs/common';
import { AuthModule } from './auth/auth.module';
import { DemoModule } from './demo/demo.module';
import { ArticlesModule } from './articles/articles.module';

/**
 * Root application module
 * Imports all feature modules and provides global configuration
 */
@Module({
  imports: [
    AuthModule, // JWT authentication and user management
    DemoModule, // Demo endpoints for testing caching, errors, and idempotency
    ArticlesModule, // Article CRUD operations with pagination and search
  ],
  controllers: [],
  providers: [],
})
export class AppModule {}