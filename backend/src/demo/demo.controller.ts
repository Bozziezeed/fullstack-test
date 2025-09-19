import {
  Controller,
  Get,
  Query,
  Req,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiQuery } from '@nestjs/swagger';
import { DemoService, RandomResponse } from './demo.service';
import { PaginationDto, PaginatedResponse } from '../common/dto/pagination.dto';

/**
 * Demo Controller for Testing Backend Features
 *
 * Purpose:
 * - Provides endpoints for testing request correlation, caching, and validation
 * - Demonstrates error handling with proper logging
 * - Implements pagination with search/filter capabilities
 * - Includes comprehensive Swagger documentation with examples
 */

// DTO classes for Swagger documentation
export class EchoResponseDto {
  requestId: string;
  x: string;
}

export class DemoItemDto {
  id: number;
  title: string;
  description: string;
  createdAt: string;
}

export class PaginatedItemsResponseDto {
  total: number;
  items: DemoItemDto[];
  offset: number;
  limit: number;
  hasMore: boolean;
}


@ApiTags('Demo')
@Controller('demo')
export class DemoController {
  constructor(
    private readonly demoService: DemoService,
  ) {}

  /**
   * Echo endpoint for testing request ID correlation
   *
   * Returns the provided query parameter along with the request ID
   * for testing request correlation and logging functionality.
   *
   * @param x Query parameter to echo back
   * @param req Express request object with request ID
   * @returns Echo response with request ID and parameter
   */
  @Get('echo')
  @ApiOperation({
    summary: 'Echo request with correlation ID',
    description: 'Returns query parameter and request ID for testing request correlation',
  })
  @ApiQuery({
    name: 'x',
    description: 'Parameter to echo back',
    required: false,
    example: 'hello',
  })
  @ApiResponse({
    status: 200,
    description: 'Echo response with request ID',
    type: EchoResponseDto,
    example: {
      requestId: 'req-12345-abcd',
      x: 'hello',
    },
  })
  echo(@Query('x') x: string = '', @Req() req: any): EchoResponseDto {
    // Request ID is available via Express.Request.id (set by RequestIdMiddleware)
    return {
      requestId: req?.id || 'unknown',
      x,
    };
  }

  /**
   * Error endpoint for testing error handling and correlation
   *
   * Deliberately throws a 500 error to test error handling,
   * logging, and request correlation functionality.
   *
   * @throws InternalServerErrorException Always throws for testing
   */
  @Get('error')
  @ApiOperation({
    summary: 'Trigger error for testing',
    description: 'Deliberately throws 500 error to test error handling and request correlation',
  })
  @ApiResponse({
    status: 500,
    description: 'Internal server error (deliberate)',
    example: {
      statusCode: 500,
      message: 'This is a deliberate error for testing request correlation and logging',
      error: 'InternalServerError',
      timestamp: '2024-01-01T12:00:00.000Z',
      path: '/demo/error',
      requestId: 'req-12345-abcd',
    },
  })
  triggerError(): never {
    this.demoService.simulateError();
  }

  /**
   * Random value generation with caching and hit tracking
   *
   * Demonstrates caching behavior with TTL and service-level hit counting.
   * Same 'q' parameter within 60 seconds returns cached value.
   *
   * @param q Query parameter for cache key
   * @returns Random response with hit tracking
   */
  @Get('random')
  @ApiOperation({
    summary: 'Generate cached random value',
    description: 'Returns random value with caching (60s TTL) and hit tracking',
  })
  @ApiQuery({
    name: 'q',
    description: 'Query parameter for cache key',
    required: false,
    example: 'test',
  })
  @ApiResponse({
    status: 200,
    description: 'Random value with cache and hit information',
    example: {
      q: 'test',
      value: 742856,
      hits: 3,
    },
  })
  async getRandomValue(@Query('q') q: string = 'default'): Promise<RandomResponse> {
    return this.demoService.getRandomValue(q);
  }

  /**
   * Paginated items with validation and filtering
   *
   * Demonstrates pagination, validation, search filtering, and stable sorting.
   * Validates offset/limit bounds and provides helpful error messages.
   *
   * @param pagination Query parameters for pagination and filtering
   * @returns Paginated response with demo items
   */
  @Get('items')
  @ApiOperation({
    summary: 'Get paginated demo items',
    description: 'Returns paginated list of demo items with optional search filtering',
  })
  @ApiQuery({
    name: 'offset',
    description: 'Number of items to skip',
    required: false,
    type: 'number',
    example: 0,
  })
  @ApiQuery({
    name: 'limit',
    description: 'Number of items to return',
    required: false,
    type: 'number',
    example: 20,
  })
  @ApiQuery({
    name: 'q',
    description: 'Search query (case-insensitive)',
    required: false,
    type: 'string',
    example: 'item',
  })
  @ApiResponse({
    status: 200,
    description: 'Paginated items response',
    type: PaginatedItemsResponseDto,
  })
  @ApiResponse({
    status: 400,
    description: 'Validation error',
    example: {
      statusCode: 400,
      message: ['Limit must be at least 1', 'Offset must be at least 0'],
      error: 'Bad Request',
      timestamp: '2024-01-01T12:00:00.000Z',
      path: '/demo/items',
      requestId: 'req-12345-abcd',
    },
  })
  async getDemoItems(@Query() pagination: PaginationDto): Promise<PaginatedResponse<any>> {
    return this.demoService.getDemoItems(pagination);
  }

}
