import { Module } from '@nestjs/common';
import { ArticlesController } from './articles.controller';
import { ArticlesService } from './articles.service';

/**
 * Articles Module
 *
 * Purpose:
 * - Provides article management functionality
 * - Handles CRUD operations with proper authentication
 * - Implements search and pagination for article listings
 * - Manages in-memory article store for demonstration
 * - Supports protected article creation for authenticated users
 *
 * Features:
 * - Article list with search and pagination
 * - Individual article details retrieval
 * - Protected article creation (JWT required)
 * - Comprehensive validation and error handling
 */
@Module({
  controllers: [ArticlesController],
  providers: [ArticlesService],
  exports: [ArticlesService], // Export for other modules if needed
})
export class ArticlesModule {}