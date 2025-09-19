import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException } from '@nestjs/common';
import { ArticlesService } from '../articles.service';

describe('ArticlesService', () => {
  let service: ArticlesService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [ArticlesService],
    }).compile();

    service = module.get<ArticlesService>(ArticlesService);
  });

  describe('initialization', () => {
    it('should initialize with 30 sample articles', () => {
      const stats = service.getStats();
      expect(stats.total).toBe(30);
      expect(stats.published).toBeGreaterThan(0);
      expect(stats.authors).toContain('admin@example.com');
    });
  });

  describe('getArticles', () => {
    it('should return paginated articles with default parameters', async () => {
      const result = await service.getArticles({});

      expect(result).toMatchObject({
        offset: 0,
        limit: 20,
        hasMore: expect.any(Boolean),
        total: expect.any(Number),
        items: expect.any(Array),
      });

      expect(result.items.length).toBeLessThanOrEqual(20);
      result.items.forEach(article => {
        expect(article.published).toBe(true); // Only published articles
      });
    });

    it('should respect offset and limit parameters', async () => {
      const pagination = { offset: 5, limit: 10 };
      const result = await service.getArticles(pagination);

      expect(result.offset).toBe(5);
      expect(result.limit).toBe(10);
      expect(result.items.length).toBeLessThanOrEqual(10);
    });

    it('should filter articles by search query', async () => {
      // First, get all articles to see what we have
      const allArticles = await service.getArticles({});

      // Search for a common term that should exist in titles
      const searchResult = await service.getArticles({ q: 'Article' });

      expect(searchResult.total).toBeGreaterThan(0);
      expect(searchResult.total).toBeLessThanOrEqual(allArticles.total);

      // All returned articles should match the search term
      searchResult.items.forEach(article => {
        const matchesTitle = article.title.toLowerCase().includes('article');
        const matchesContent = article.content.toLowerCase().includes('article');
        const matchesAuthor = article.author.toLowerCase().includes('article');
        const matchesTags = article.tags.some(tag => tag.toLowerCase().includes('article'));

        expect(matchesTitle || matchesContent || matchesAuthor || matchesTags).toBe(true);
      });
    });

    it('should return empty results for non-matching search', async () => {
      const result = await service.getArticles({ q: 'nonexistentkeyword12345' });

      expect(result.total).toBe(0);
      expect(result.items).toEqual([]);
      expect(result.hasMore).toBe(false);
    });

    it('should perform case-insensitive search', async () => {
      const lowerResult = await service.getArticles({ q: 'modern' });
      const upperResult = await service.getArticles({ q: 'MODERN' });
      const mixedResult = await service.getArticles({ q: 'Modern' });

      expect(lowerResult.total).toBe(upperResult.total);
      expect(lowerResult.total).toBe(mixedResult.total);
    });

    it('should sort articles by creation date (newest first)', async () => {
      const result = await service.getArticles({ limit: 10 });

      if (result.items.length > 1) {
        for (let i = 0; i < result.items.length - 1; i++) {
          const currentDate = new Date(result.items[i].createdAt);
          const nextDate = new Date(result.items[i + 1].createdAt);
          expect(currentDate.getTime()).toBeGreaterThanOrEqual(nextDate.getTime());
        }
      }
    });

    it('should calculate hasMore correctly', async () => {
      // Get first page
      const firstPage = await service.getArticles({ offset: 0, limit: 5 });

      if (firstPage.total > 5) {
        expect(firstPage.hasMore).toBe(true);
      } else {
        expect(firstPage.hasMore).toBe(false);
      }

      // Get last possible page
      const lastPageOffset = Math.max(0, firstPage.total - 5);
      const lastPage = await service.getArticles({ offset: lastPageOffset, limit: 5 });
      expect(lastPage.hasMore).toBe(false);
    });
  });

  describe('getArticleById', () => {
    it('should return article for valid published ID', async () => {
      // Get a published article ID from the list
      const articles = await service.getArticles({ limit: 1 });
      if (articles.items.length > 0) {
        const articleId = articles.items[0].id;
        const result = await service.getArticleById(articleId);

        expect(result).toMatchObject({
          id: articleId,
          title: expect.any(String),
          content: expect.any(String),
          author: expect.any(String),
          createdAt: expect.any(String),
          updatedAt: expect.any(String),
          tags: expect.any(Array),
          published: true,
        });
      }
    });

    it('should throw NotFoundException for invalid ID', async () => {
      await expect(service.getArticleById(999999)).rejects.toThrow(
        new NotFoundException({
          message: 'Article with ID 999999 not found',
          error: 'NotFound',
          statusCode: 404,
        }),
      );
    });

    it('should not return unpublished articles', async () => {
      // This test assumes there might be unpublished articles in the dataset
      // We can't easily test this without manipulating the internal state
      // but the implementation ensures only published articles are returned
      const allArticles = await service.getAllArticles();
      const unpublishedArticle = allArticles.find(article => !article.published);

      if (unpublishedArticle) {
        await expect(service.getArticleById(unpublishedArticle.id)).rejects.toThrow(
          NotFoundException,
        );
      }
    });
  });

  describe('createArticle', () => {
    it('should create article with all fields', async () => {
      const createRequest = {
        title: 'Test Article',
        content: 'This is test content',
        tags: ['test', 'article'],
        published: true,
      };

      const result = await service.createArticle(createRequest, 'test@example.com');

      expect(result).toMatchObject({
        id: expect.any(Number),
        title: 'Test Article',
        content: 'This is test content',
        author: 'test@example.com',
        createdAt: expect.any(String),
        updatedAt: expect.any(String),
        tags: ['test', 'article'],
        published: true,
      });

      // Verify dates are valid ISO strings
      expect(new Date(result.createdAt).toISOString()).toBe(result.createdAt);
      expect(new Date(result.updatedAt).toISOString()).toBe(result.updatedAt);
      expect(result.createdAt).toBe(result.updatedAt); // Should be same for new articles
    });

    it('should create article with minimal fields', async () => {
      const createRequest = {
        title: 'Minimal Article',
        content: 'Minimal content',
      };

      const result = await service.createArticle(createRequest, 'minimal@example.com');

      expect(result).toMatchObject({
        id: expect.any(Number),
        title: 'Minimal Article',
        content: 'Minimal content',
        author: 'minimal@example.com',
        tags: [],
        published: true, // Default to published
      });
    });

    it('should create draft article when published is false', async () => {
      const createRequest = {
        title: 'Draft Article',
        content: 'Draft content',
        published: false,
      };

      const result = await service.createArticle(createRequest, 'draft@example.com');

      expect(result.published).toBe(false);
    });

    it('should assign unique incrementing IDs', async () => {
      const createRequest = {
        title: 'ID Test Article',
        content: 'Testing ID assignment',
      };

      const article1 = await service.createArticle(createRequest, 'test@example.com');
      const article2 = await service.createArticle(createRequest, 'test@example.com');

      expect(article2.id).toBe(article1.id + 1);
    });

    it('should handle empty tags array', async () => {
      const createRequest = {
        title: 'No Tags Article',
        content: 'Article without tags',
        tags: [],
      };

      const result = await service.createArticle(createRequest, 'notags@example.com');

      expect(result.tags).toEqual([]);
    });
  });

  describe('getAllArticles', () => {
    it('should return all articles when no author filter', async () => {
      const result = await service.getAllArticles();
      const stats = service.getStats();

      expect(result.length).toBe(stats.total);
    });

    it('should filter by author email', async () => {
      const authorEmail = 'admin@example.com';
      const result = await service.getAllArticles(authorEmail);

      result.forEach(article => {
        expect(article.author).toBe(authorEmail);
      });
    });

    it('should include unpublished articles', async () => {
      // Create an unpublished article first
      const createRequest = {
        title: 'Unpublished Test',
        content: 'This should be included in getAllArticles',
        published: false,
      };

      const created = await service.createArticle(createRequest, 'test@example.com');
      const allArticles = await service.getAllArticles();

      expect(allArticles).toContainEqual(expect.objectContaining({
        id: created.id,
        published: false,
      }));
    });
  });

  describe('getStats', () => {
    it('should return correct statistics', async () => {
      const stats = service.getStats();

      expect(stats).toMatchObject({
        total: expect.any(Number),
        published: expect.any(Number),
        unpublished: expect.any(Number),
        authors: expect.any(Array),
      });

      expect(stats.total).toBe(stats.published + stats.unpublished);
      expect(stats.authors.length).toBeGreaterThan(0);
      expect(stats.authors).toContain('admin@example.com');
    });

    it('should update statistics after creating articles', async () => {
      const statsBefore = service.getStats();

      await service.createArticle({
        title: 'Stats Test',
        content: 'Testing stats update',
      }, 'newauthor@example.com');

      const statsAfter = service.getStats();

      expect(statsAfter.total).toBe(statsBefore.total + 1);
      expect(statsAfter.published).toBe(statsBefore.published + 1);
      expect(statsAfter.authors).toContain('newauthor@example.com');
    });
  });
});