import {
  Controller,
  Get,
  Post,
  Param,
  Query,
  Body,
  UseGuards,
  ParseIntPipe,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiParam,
  ApiQuery,
  ApiBody,
} from '@nestjs/swagger';
import { ArticlesService, Article, CreateArticleRequest } from './articles.service';
import { JwtAuthGuard, JwtPayload } from '../common/guards/jwt-auth.guard';
import { User } from '../common/decorators/user.decorator';
import { PaginationDto, PaginatedResponse } from '../common/dto/pagination.dto';

/**
 * Articles Controller
 *
 * Purpose:
 * - Provides public endpoints for article browsing
 * - Implements protected endpoints for article creation
 * - Supports pagination and search functionality
 * - Includes comprehensive Swagger documentation
 *
 * Public Endpoints:
 * - GET /articles - List articles with pagination/search
 * - GET /articles/:id - Get specific article details
 *
 * Protected Endpoints:
 * - POST /articles - Create new article (JWT required)
 */

// DTO classes for Swagger documentation
export class ArticleDto {
  id: number;
  title: string;
  content: string;
  author: string;
  createdAt: string;
  updatedAt: string;
  tags: string[];
  published: boolean;
}

export class PaginatedArticlesResponseDto {
  total: number;
  items: ArticleDto[];
  offset: number;
  limit: number;
  hasMore: boolean;
}

export class CreateArticleDto {
  title: string;
  content: string;
  tags?: string[];
  published?: boolean;
}

@ApiTags('Articles')
@Controller('articles')
export class ArticlesController {
  constructor(private readonly articlesService: ArticlesService) {}

  /**
   * Get paginated list of published articles
   *
   * Returns a paginated list of published articles with optional search functionality.
   * Supports filtering by title, content, author, and tags.
   *
   * @param pagination Query parameters for pagination and search
   * @returns Paginated articles response
   */
  @Get()
  @ApiOperation({
    summary: 'Get paginated articles',
    description: 'Returns paginated list of published articles with optional search',
  })
  @ApiQuery({
    name: 'offset',
    description: 'Number of articles to skip',
    required: false,
    type: 'number',
    example: 0,
  })
  @ApiQuery({
    name: 'limit',
    description: 'Number of articles to return',
    required: false,
    type: 'number',
    example: 20,
  })
  @ApiQuery({
    name: 'search',
    description: 'Search query for title, content, author, or tags',
    required: false,
    type: 'string',
    example: 'web development',
  })
  @ApiResponse({
    status: 200,
    description: 'Articles retrieved successfully',
    type: PaginatedArticlesResponseDto,
  })
  @ApiResponse({
    status: 400,
    description: 'Invalid pagination parameters',
    example: {
      statusCode: 400,
      message: ['Limit must be at least 1', 'Offset must be at least 0'],
      error: 'Bad Request',
      timestamp: '2024-01-01T12:00:00.000Z',
      path: '/articles',
      requestId: 'req-12345-abcd',
    },
  })
  async getArticles(@Query() pagination: PaginationDto): Promise<PaginatedResponse<Article>> {
    return this.articlesService.getArticles(pagination);
  }

  /**
   * Get article by ID
   *
   * Returns detailed information about a specific published article.
   *
   * @param id Article ID
   * @returns Article details
   */
  @Get(':id')
  @ApiOperation({
    summary: 'Get article by ID',
    description: 'Returns detailed information about a specific published article',
  })
  @ApiParam({
    name: 'id',
    description: 'Article ID',
    type: 'number',
    example: 1,
  })
  @ApiResponse({
    status: 200,
    description: 'Article retrieved successfully',
    type: ArticleDto,
    example: {
      id: 1,
      title: 'Sample Article 1: Getting Started with Modern Web Development',
      content: 'This is the content for sample article 1...',
      author: 'admin@example.com',
      createdAt: '2024-01-01T12:00:00.000Z',
      updatedAt: '2024-01-01T12:00:00.000Z',
      tags: ['technology', 'tutorial'],
      published: true,
    },
  })
  @ApiResponse({
    status: 404,
    description: 'Article not found',
    example: {
      statusCode: 404,
      message: 'Article with ID 999 not found',
      error: 'NotFound',
      timestamp: '2024-01-01T12:00:00.000Z',
      path: '/articles/999',
      requestId: 'req-12345-abcd',
    },
  })
  async getArticleById(@Param('id', ParseIntPipe) id: number): Promise<Article> {
    return this.articlesService.getArticleById(id);
  }

  /**
   * Create new article (Protected)
   *
   * Creates a new article. Requires valid JWT token.
   * The authenticated user becomes the article author.
   *
   * @param createRequest Article creation data
   * @param user Authenticated user from JWT token
   * @returns Created article
   */
  @Post()
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({
    summary: 'Create new article',
    description: 'Creates a new article. Requires authentication.',
  })
  @ApiBody({
    type: CreateArticleDto,
    description: 'Article creation data',
    examples: {
      tutorial: {
        summary: 'Tutorial article',
        description: 'Example of creating a tutorial article',
        value: {
          title: 'How to Build a REST API with NestJS',
          content: 'In this comprehensive tutorial, we will learn how to build a scalable REST API using NestJS framework...',
          tags: ['nestjs', 'tutorial', 'api'],
          published: true,
        },
      },
      draft: {
        summary: 'Draft article',
        description: 'Example of creating a draft article',
        value: {
          title: 'Work in Progress Article',
          content: 'This article is still being written...',
          tags: ['draft'],
          published: false,
        },
      },
    },
  })
  @ApiResponse({
    status: 201,
    description: 'Article created successfully',
    type: ArticleDto,
  })
  @ApiResponse({
    status: 401,
    description: 'Authentication required',
    example: {
      statusCode: 401,
      message: 'Access token is required',
      error: 'Unauthorized',
      timestamp: '2024-01-01T12:00:00.000Z',
      path: '/articles',
      requestId: 'req-12345-abcd',
    },
  })
  @ApiResponse({
    status: 400,
    description: 'Invalid article data',
    example: {
      statusCode: 400,
      message: ['Title should not be empty', 'Content should not be empty'],
      error: 'Bad Request',
      timestamp: '2024-01-01T12:00:00.000Z',
      path: '/articles',
      requestId: 'req-12345-abcd',
    },
  })
  async createArticle(
    @Body() createRequest: CreateArticleRequest,
    @User() user: JwtPayload,
  ): Promise<Article> {
    return this.articlesService.createArticle(createRequest, user.email);
  }
}