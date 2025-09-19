import { IsOptional, IsInt, Min, Max, IsString } from 'class-validator';
import { Type, Transform } from 'class-transformer';
import { ApiPropertyOptional } from '@nestjs/swagger';

/**
 * Pagination and filtering DTO for list endpoints
 *
 * Purpose:
 * - Standardizes pagination parameters across the application
 * - Provides validation for offset/limit bounds
 * - Supports optional search/filter functionality
 * - Transforms string query parameters to appropriate types
 *
 * Constraints:
 * - offset: 0-1000 (prevent excessive skipping)
 * - limit: 1-50 (reasonable page sizes)
 * - q: optional search query string
 *
 * Usage:
 * - Extend this DTO for specific list endpoints
 * - Apply validation decorators for automatic parameter validation
 * - Use Transform decorators for type conversion from query strings
 */
export class PaginationDto {
  @ApiPropertyOptional({
    description: 'Number of records to skip',
    minimum: 0,
    maximum: 1000,
    default: 0,
    example: 0,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'Offset must be an integer' })
  @Min(0, { message: 'Offset must be at least 0' })
  @Max(1000, { message: 'Offset cannot exceed 1000' })
  offset?: number = 0;

  @ApiPropertyOptional({
    description: 'Number of records to return',
    minimum: 1,
    maximum: 50,
    default: 20,
    example: 20,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'Limit must be an integer' })
  @Min(1, { message: 'Limit must be at least 1' })
  @Max(50, { message: 'Limit cannot exceed 50' })
  limit?: number = 20;

  @ApiPropertyOptional({
    description: 'Search query string (case-insensitive)',
    example: 'search term',
  })
  @IsOptional()
  @IsString({ message: 'Search query must be a string' })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  q?: string;
}

/**
 * Standardized pagination response format
 */
export interface PaginatedResponse<T> {
  /** Total number of items matching the query */
  total: number;
  /** Array of items for the current page */
  items: T[];
  /** Current page offset */
  offset: number;
  /** Number of items per page */
  limit: number;
  /** Whether there are more items available */
  hasMore: boolean;
}