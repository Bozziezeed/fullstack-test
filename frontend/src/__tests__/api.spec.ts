import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { api, authApi, articlesApi, ApiError } from '../lib/api';
import { server } from '../mocks/server';
import { http, HttpResponse } from 'msw';

/**
 * API Wrapper Tests
 *
 * Purpose:
 * - Test API wrapper functionality
 * - Verify request/response handling
 * - Test authentication integration
 * - Validate error handling
 */

describe('API Wrapper', () => {
  beforeEach(() => {
    // Clear localStorage before each test
    localStorage.clear();
  });

  afterEach(() => {
    localStorage.clear();
  });

  describe('Request ID Generation', () => {
    it('should generate and include x-request-id header', async () => {
      let capturedHeaders: Record<string, string> = {};

      // Override handler to capture headers
      server.use(
        http.get('http://localhost:3000/demo/echo', ({ request }) => {
          capturedHeaders = Object.fromEntries(request.headers.entries());
          return HttpResponse.json({
            requestId: request.headers.get('x-request-id') || 'none',
            x: 'test',
          });
        })
      );

      await api.get('/demo/echo', { x: 'test' });

      expect(capturedHeaders['x-request-id']).toBeDefined();
      expect(capturedHeaders['x-request-id']).toMatch(/^[0-9a-f-]{36}$/); // UUID format
    });

    it('should include Authorization header when token exists', async () => {
      let capturedHeaders: Record<string, string> = {};
      localStorage.setItem('authToken', 'test-token-123');

      server.use(
        http.get('http://localhost:3000/auth/profile', ({ request }) => {
          capturedHeaders = Object.fromEntries(request.headers.entries());
          return HttpResponse.json({ id: '1', email: 'test@example.com' });
        })
      );

      await api.get('/auth/profile');

      expect(capturedHeaders['authorization'] || capturedHeaders['Authorization']).toBe(
        'Bearer test-token-123'
      );
    });
  });

  describe('HTTP Methods', () => {
    it('should make GET requests with query parameters', async () => {
      const response = await api.get('/demo/echo', { x: 'hello', q: 'world' });
      expect(response.x).toBe('hello');
    });

    it('should make POST requests with JSON body', async () => {
      const response = await authApi.login('admin@example.com', 'admin123');
      expect(response.accessToken).toBeDefined();
    });

    it('should handle empty responses', async () => {
      server.use(
        http.get('http://localhost:3000/test-empty', () => {
          return new HttpResponse('', { status: 204 });
        })
      );

      const response = await api.get('/test-empty');
      expect(response).toBe('');
    });
  });

  describe('Error Handling', () => {
    it('should throw ApiError for HTTP errors', async () => {
      try {
        await api.get('/demo/error');
        expect.fail('Should have thrown an error');
      } catch (error) {
        expect(error).toBeInstanceOf(ApiError);
        expect((error as ApiError).status).toBe(500);
        expect((error as ApiError).message).toContain('deliberate error');
        expect((error as ApiError).requestId).toBeDefined();
      }
    });

    it('should handle network errors', async () => {
      server.use(
        http.get('http://localhost:3000/network-error', () => {
          return HttpResponse.error();
        })
      );

      try {
        await api.get('/network-error');
        expect.fail('Should have thrown an error');
      } catch (error) {
        expect(error).toBeInstanceOf(ApiError);
        expect((error as ApiError).status).toBe(0);
        expect((error as ApiError).statusText).toBe('Network Error');
        expect((error as ApiError).message).toBe('Network error or server unavailable');
      }
    });

    it('should handle malformed JSON responses', async () => {
      server.use(
        http.get('http://localhost:3000/malformed', () => {
          return new HttpResponse('{ invalid json }', {
            headers: { 'content-type': 'application/json' },
          });
        })
      );

      try {
        await api.get('/malformed');
        expect.fail('Should have thrown an error');
      } catch (error) {
        expect(error).toBeInstanceOf(ApiError);
        expect((error as ApiError).status).toBe(0);
        expect((error as ApiError).message).toBe('Network error or server unavailable');
      }
    });
  });
});

describe('Authentication API', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    localStorage.clear();
  });

  describe('login', () => {
    it('should login with valid credentials and store token', async () => {
      const response = await authApi.login('admin@example.com', 'admin123');

      expect(response.accessToken).toBeDefined();
      expect(response.accessToken).toMatch(/^eyJ/); // JWT format

      // Check token is stored in localStorage
      const storedToken = localStorage.getItem('authToken');
      expect(storedToken).toBe(response.accessToken);
      expect(storedToken).not.toBeNull();
    });

    it('should throw error for invalid credentials', async () => {
      try {
        await authApi.login('wrong@example.com', 'wrongpass');
        expect.fail('Should have thrown an error');
      } catch (error) {
        expect(error).toBeInstanceOf(ApiError);
        expect((error as ApiError).status).toBe(401);
        expect((error as ApiError).message).toContain('Invalid email or password');
      }
    });

    it('should be case-insensitive for email', async () => {
      const response = await authApi.login('ADMIN@EXAMPLE.COM', 'admin123');
      expect(response.accessToken).toBeDefined();
    });
  });

  describe('getProfile', () => {
    it('should get profile with valid token', async () => {
      // Login first to get token
      await authApi.login('user@example.com', 'user123');

      const profile = await authApi.getProfile();
      expect(profile.id).toBeDefined();
      expect(profile.email).toBe('user@example.com');
    });

    it('should throw error without token', async () => {
      try {
        await authApi.getProfile();
        expect.fail('Should have thrown an error');
      } catch (error) {
        expect(error).toBeInstanceOf(ApiError);
        expect((error as ApiError).status).toBe(401);
      }
    });
  });

  describe('utility methods', () => {
    it('should check authentication status', () => {
      expect(authApi.isAuthenticated()).toBe(false);

      localStorage.setItem('authToken', 'test-token');
      expect(authApi.isAuthenticated()).toBe(true);
    });

    it('should logout and clear token', () => {
      localStorage.setItem('authToken', 'test-token');
      expect(authApi.isAuthenticated()).toBe(true);

      authApi.logout();
      expect(authApi.isAuthenticated()).toBe(false);
      expect(localStorage.getItem('authToken')).toBeNull();
    });
  });
});

describe('Articles API', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  describe('getArticles', () => {
    it('should fetch articles with default parameters', async () => {
      const response = await articlesApi.getArticles();

      expect(response.items).toBeInstanceOf(Array);
      expect(response.total).toBeGreaterThan(0);
      expect(response.offset).toBe(0);
      expect(response.limit).toBe(20);
      expect(typeof response.hasMore).toBe('boolean');
    });

    it('should apply search filter', async () => {
      const response = await articlesApi.getArticles({ q: 'Modern Web' });

      expect(response.items.length).toBeGreaterThan(0);
      response.items.forEach(article => {
        const matchFound =
          article.title.toLowerCase().includes('modern web') ||
          article.content.toLowerCase().includes('modern web') ||
          article.author.toLowerCase().includes('modern web') ||
          article.tags.some(tag => tag.toLowerCase().includes('modern web'));
        expect(matchFound).toBe(true);
      });
    });

    it('should handle pagination parameters', async () => {
      const response = await articlesApi.getArticles({ offset: 5, limit: 10 });

      expect(response.offset).toBe(5);
      expect(response.limit).toBe(10);
      expect(response.items.length).toBeLessThanOrEqual(10);
    });

    it('should return empty results for non-matching search', async () => {
      const response = await articlesApi.getArticles({ q: 'nonexistentkeyword12345' });

      expect(response.items).toEqual([]);
      expect(response.total).toBe(0);
      expect(response.hasMore).toBe(false);
    });
  });

  describe('getArticle', () => {
    it('should fetch single article by ID', async () => {
      const article = await articlesApi.getArticle(1);

      expect(article.id).toBe(1);
      expect(article.title).toBeDefined();
      expect(article.content).toBeDefined();
      expect(article.author).toBeDefined();
      expect(article.published).toBe(true);
    });

    it('should throw 404 for non-existent article', async () => {
      try {
        await articlesApi.getArticle(999);
        expect.fail('Should have thrown an error');
      } catch (error) {
        expect(error).toBeInstanceOf(ApiError);
        expect((error as ApiError).status).toBe(404);
        expect((error as ApiError).message).toContain('not found');
      }
    });
  });

  describe('createArticle', () => {
    it('should create article with authentication', async () => {
      // Login first
      await authApi.login('admin@example.com', 'admin123');

      const articleData = {
        title: 'Test Article',
        content: 'Test content',
        tags: ['test'],
        published: true,
      };

      const createdArticle = await articlesApi.createArticle(articleData);

      expect(createdArticle.id).toBeDefined();
      expect(createdArticle.title).toBe('Test Article');
      expect(createdArticle.content).toBe('Test content');
      expect(createdArticle.author).toBe('admin@example.com');
      expect(createdArticle.tags).toEqual(['test']);
    });

    it('should throw 401 without authentication', async () => {
      const articleData = {
        title: 'Test Article',
        content: 'Test content',
      };

      try {
        await articlesApi.createArticle(articleData);
        expect.fail('Should have thrown an error');
      } catch (error) {
        expect(error).toBeInstanceOf(ApiError);
        expect((error as ApiError).status).toBe(401);
      }
    });
  });
});
