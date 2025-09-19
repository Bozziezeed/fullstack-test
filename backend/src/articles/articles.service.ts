import { Injectable, NotFoundException } from '@nestjs/common';
import { PaginationDto, PaginatedResponse } from '../common/dto/pagination.dto';

/**
 * Articles Service for Content Management
 *
 * Purpose:
 * - Manages in-memory article collection for demonstration
 * - Provides CRUD operations with proper error handling
 * - Implements search functionality with case-insensitive matching
 * - Supports pagination with stable sorting
 * - Handles article creation with automatic ID generation
 *
 * In Production:
 * - Replace in-memory storage with database (PostgreSQL, MongoDB, etc.)
 * - Add proper content validation and sanitization
 * - Implement article versioning and audit trails
 * - Add content moderation and approval workflows
 */

export interface Article {
  id: number;
  title: string;
  content: string;
  author: string;
  createdAt: string;
  updatedAt: string;
  tags: string[];
  published: boolean;
}

export interface CreateArticleRequest {
  title: string;
  content: string;
  tags?: string[];
  published?: boolean;
}

@Injectable()
export class ArticlesService {
  private articles: Article[] = [];
  private nextId = 1;

  constructor() {
    // Initialize with 30 sample articles for testing
    this.initializeSampleArticles();
  }

  /**
   * Get paginated list of articles with optional search
   *
   * @param pagination Pagination and search parameters
   * @returns Paginated article response
   *
   * Features:
   * - Case-insensitive search across title, content, and author
   * - Stable sorting by creation date (newest first)
   * - Configurable pagination with offset/limit
   * - Only returns published articles for public access
   */
  async getArticles(pagination: PaginationDto): Promise<PaginatedResponse<Article>> {
    const { offset = 0, limit = 20, q } = pagination;

    // Filter to only published articles
    let filteredArticles = this.articles.filter(article => article.published);

    // Apply search filter if provided
    if (q) {
      const searchTerm = q.toLowerCase();
      filteredArticles = filteredArticles.filter(article =>
        article.title.toLowerCase().includes(searchTerm) ||
        article.content.toLowerCase().includes(searchTerm) ||
        article.author.toLowerCase().includes(searchTerm) ||
        article.tags.some(tag => tag.toLowerCase().includes(searchTerm))
      );
    }

    // Stable sort by creation date (newest first)
    const sortedArticles = [...filteredArticles].sort((a, b) =>
      new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );

    // Apply pagination
    const items = sortedArticles.slice(offset, offset + limit);
    const total = sortedArticles.length;
    const hasMore = offset + limit < total;

    console.log(`📰 Articles query: offset=${offset}, limit=${limit}, search="${q || ''}", total=${total}`);

    return {
      total,
      items,
      offset,
      limit,
      hasMore,
    };
  }

  /**
   * Get article by ID
   *
   * @param id Article ID
   * @returns Single article
   * @throws NotFoundException if article not found or not published
   */
  async getArticleById(id: number): Promise<Article> {
    const article = this.articles.find(a => a.id === id && a.published);

    if (!article) {
      throw new NotFoundException({
        message: `Article with ID ${id} not found`,
        error: 'NotFound',
        statusCode: 404,
      });
    }

    console.log(`📄 Article retrieved: ID=${id}, title="${article.title}"`);
    return article;
  }

  /**
   * Create new article
   *
   * @param createRequest Article creation data
   * @param authorEmail Email of the authenticated user
   * @returns Created article
   */
  async createArticle(
    createRequest: CreateArticleRequest,
    authorEmail: string,
  ): Promise<Article> {
    const now = new Date().toISOString();

    const newArticle: Article = {
      id: this.nextId++,
      title: createRequest.title,
      content: createRequest.content,
      author: authorEmail,
      createdAt: now,
      updatedAt: now,
      tags: createRequest.tags || [],
      published: createRequest.published !== false, // Default to published
    };

    this.articles.push(newArticle);

    console.log(`✨ Article created: ID=${newArticle.id}, title="${newArticle.title}", author="${authorEmail}"`);
    return newArticle;
  }

  /**
   * Get all articles (including unpublished) for admin/author use
   *
   * @param authorEmail Filter by author email (optional)
   * @returns All articles for the specified author or all if admin
   */
  async getAllArticles(authorEmail?: string): Promise<Article[]> {
    if (authorEmail) {
      return this.articles.filter(article => article.author === authorEmail);
    }
    return [...this.articles]; // Return copy to prevent mutation
  }

  /**
   * Get article statistics
   */
  getStats(): {
    total: number;
    published: number;
    unpublished: number;
    authors: string[];
  } {
    const published = this.articles.filter(a => a.published).length;
    const authors = [...new Set(this.articles.map(a => a.author))];

    return {
      total: this.articles.length,
      published,
      unpublished: this.articles.length - published,
      authors,
    };
  }

  /**
   * Initialize sample articles for testing and demonstration
   */
  private initializeSampleArticles(): void {
    const sampleAuthors = ['admin@example.com', 'user@example.com', 'editor@example.com'];
    const sampleTags = ['technology', 'science', 'business', 'lifestyle', 'tutorial', 'news'];

    for (let i = 1; i <= 30; i++) {
      const author = sampleAuthors[i % sampleAuthors.length];
      const tagCount = Math.floor(Math.random() * 3) + 1;
      const articleTags: string[] = [];

      for (let j = 0; j < tagCount; j++) {
        const tag = sampleTags[Math.floor(Math.random() * sampleTags.length)];
        if (!articleTags.includes(tag)) {
          articleTags.push(tag);
        }
      }

      const createdAt = new Date(
        Date.now() - Math.random() * 30 * 24 * 60 * 60 * 1000 // Random date within last 30 days
      ).toISOString();

      this.articles.push({
        id: i,
        title: `Sample Article ${i}: ${this.generateTitle(i)}`,
        content: this.generateContent(i),
        author,
        createdAt,
        updatedAt: createdAt,
        tags: articleTags,
        published: Math.random() > 0.1, // 90% published, 10% draft
      });
    }

    this.nextId = 31; // Set next ID after sample articles
    console.log(`🔄 Initialized ${this.articles.length} sample articles`);
  }

  /**
   * Generate sample article title
   */
  private generateTitle(index: number): string {
    const titles = [
      'Getting Started with Modern Web Development',
      'The Future of Artificial Intelligence',
      'Best Practices for Database Design',
      'Understanding Cloud Computing Architecture',
      'Mobile Development Trends in 2024',
      'Cybersecurity Fundamentals for Developers',
      'Building Scalable Microservices',
      'Introduction to Machine Learning',
      'Responsive Web Design Principles',
      'DevOps and Continuous Integration',
    ];

    return titles[index % titles.length];
  }

  /**
   * Generate sample article content
   */
  private generateContent(index: number): string {
    return `This is the content for sample article ${index}.

In this comprehensive guide, we'll explore the fundamental concepts and practical applications that every developer should know. Whether you're a beginner or an experienced professional, this article provides valuable insights and actionable advice.

## Key Topics Covered

1. **Introduction and Overview**
   - Basic concepts and terminology
   - Historical context and evolution
   - Current industry trends

2. **Implementation Guidelines**
   - Step-by-step instructions
   - Code examples and best practices
   - Common pitfalls to avoid

3. **Advanced Techniques**
   - Performance optimization strategies
   - Scalability considerations
   - Security best practices

4. **Real-World Applications**
   - Case studies and success stories
   - Industry-specific implementations
   - Future outlook and recommendations

## Conclusion

This article serves as a comprehensive resource for understanding the topic at hand. The concepts discussed here are applicable across various domains and can significantly impact your development workflow.

*Last updated: ${new Date().toLocaleDateString()}*`;
  }
}