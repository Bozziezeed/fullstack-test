import { http, HttpResponse } from 'msw';

/**
 * MSW Mock Handlers
 *
 * Purpose:
 * - Provides mock API responses for testing
 * - Mirrors backend API schema and behavior
 * - Supports development and testing without backend
 * - Handles authentication flows and error scenarios
 *
 * Features:
 * - Complete API coverage matching backend endpoints
 * - Realistic response times and data
 * - Error simulation for testing error handling
 * - JWT token management simulation
 * - Request ID correlation
 */

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000';

// Mock data
const mockUsers = [
  { id: '1', email: 'admin@example.com', password: 'admin123' },
  { id: '2', email: 'user@example.com', password: 'user123' },
  { id: '3', email: 'test@example.com', password: 'test123' },
];

const mockArticles = Array.from({ length: 30 }, (_, i) => ({
  id: i + 1,
  title: `Sample Article ${i + 1}: ${getTitleByIndex(i)}`,
  content: getContentByIndex(i),
  author: mockUsers[i % mockUsers.length].email,
  createdAt: new Date(Date.now() - Math.random() * 30 * 24 * 60 * 60 * 1000).toISOString(),
  updatedAt: new Date(Date.now() - Math.random() * 7 * 24 * 60 * 60 * 1000).toISOString(),
  tags: getTagsByIndex(i),
  published: i < 5 ? true : Math.random() > 0.1, // First 5 always published, rest 90% published
}));

/**
 * Generate article title by index
 */
function getTitleByIndex(index: number): string {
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
 * Generate article content by index
 */
function getContentByIndex(index: number): string {
  return `This is the content for sample article ${index + 1}.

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

/**
 * Generate tags by index
 */
function getTagsByIndex(index: number): string[] {
  const allTags = [
    'technology',
    'science',
    'business',
    'lifestyle',
    'tutorial',
    'news',
    'frontend',
    'backend',
    'mobile',
    'security',
  ];
  const tagCount = Math.floor(Math.random() * 3) + 1;
  const tags: string[] = [];

  for (let i = 0; i < tagCount; i++) {
    const tag = allTags[(index + i) % allTags.length];
    if (!tags.includes(tag)) {
      tags.push(tag);
    }
  }

  return tags;
}

/**
 * Generate mock JWT token
 */
function generateMockToken(userId: string): string {
  const header = btoa(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const payload = btoa(
    JSON.stringify({
      id: userId,
      email: mockUsers.find(u => u.id === userId)?.email,
      iat: Math.floor(Date.now() / 1000),
      exp: Math.floor(Date.now() / 1000) + 3600, // 1 hour
    })
  );
  const signature = btoa('mock-signature');

  return `${header}.${payload}.${signature}`;
}

/**
 * Extract user from Authorization header
 */
function getUserFromAuth(authHeader: string | null) {
  if (!authHeader?.startsWith('Bearer ')) return null;

  const token = authHeader.replace('Bearer ', '');
  try {
    const [, payloadBase64] = token.split('.');
    const payload = JSON.parse(atob(payloadBase64));
    return mockUsers.find(u => u.id === payload.id);
  } catch {
    return null;
  }
}

/**
 * Generate request ID if not provided
 */
function getOrGenerateRequestId(request: Request): string {
  return (
    request.headers.get('x-request-id') ||
    `mock-${Date.now()}-${Math.random().toString(36).substring(2, 11)}`
  );
}

/**
 * Add request ID to response headers
 */
function addRequestIdHeader(requestId: string) {
  return { 'x-request-id': requestId };
}

export const handlers = [
  // Authentication endpoints
  http.post(`${API_BASE_URL}/auth/login`, async ({ request }) => {
    const requestId = getOrGenerateRequestId(request);

    try {
      const { email, password } = (await request.json()) as { email: string; password: string };

      const user = mockUsers.find(
        u => u.email.toLowerCase() === email.toLowerCase() && u.password === password
      );

      if (!user) {
        return HttpResponse.json(
          {
            statusCode: 401,
            message: 'Invalid email or password',
            error: 'Unauthorized',
            timestamp: new Date().toISOString(),
            path: '/auth/login',
            requestId,
          },
          {
            status: 401,
            headers: addRequestIdHeader(requestId),
          }
        );
      }

      const accessToken = generateMockToken(user.id);

      return HttpResponse.json({ accessToken }, { headers: addRequestIdHeader(requestId) });
    } catch {
      return HttpResponse.json(
        {
          statusCode: 400,
          message: 'Invalid request body',
          error: 'Bad Request',
          timestamp: new Date().toISOString(),
          path: '/auth/login',
          requestId,
        },
        {
          status: 400,
          headers: addRequestIdHeader(requestId),
        }
      );
    }
  }),

  http.get(`${API_BASE_URL}/auth/profile`, ({ request }) => {
    const requestId = getOrGenerateRequestId(request);
    const user = getUserFromAuth(request.headers.get('Authorization'));

    if (!user) {
      return HttpResponse.json(
        {
          statusCode: 401,
          message: 'Access token is required',
          error: 'Unauthorized',
          timestamp: new Date().toISOString(),
          path: '/auth/profile',
          requestId,
        },
        {
          status: 401,
          headers: addRequestIdHeader(requestId),
        }
      );
    }

    return HttpResponse.json(
      { id: user.id, email: user.email },
      { headers: addRequestIdHeader(requestId) }
    );
  }),

  // Articles endpoints
  http.get(`${API_BASE_URL}/articles`, ({ request }) => {
    const requestId = getOrGenerateRequestId(request);
    const url = new URL(request.url);

    const offset = parseInt(url.searchParams.get('offset') || '0');
    const limit = parseInt(url.searchParams.get('limit') || '20');
    const search = url.searchParams.get('q') || '';

    // Validate parameters
    if (offset < 0 || offset > 1000) {
      return HttpResponse.json(
        {
          statusCode: 400,
          message: ['Offset must be at least 0', 'Offset cannot exceed 1000'].filter(
            m => (offset < 0 && m.includes('at least')) || (offset > 1000 && m.includes('exceed'))
          ),
          error: 'Bad Request',
          timestamp: new Date().toISOString(),
          path: '/articles',
          requestId,
        },
        {
          status: 400,
          headers: addRequestIdHeader(requestId),
        }
      );
    }

    if (limit < 1 || limit > 50) {
      return HttpResponse.json(
        {
          statusCode: 400,
          message: ['Limit must be at least 1', 'Limit cannot exceed 50'].filter(
            m => (limit < 1 && m.includes('at least')) || (limit > 50 && m.includes('exceed'))
          ),
          error: 'Bad Request',
          timestamp: new Date().toISOString(),
          path: '/articles',
          requestId,
        },
        {
          status: 400,
          headers: addRequestIdHeader(requestId),
        }
      );
    }

    // Filter published articles
    let filteredArticles = mockArticles.filter(article => article.published);

    // Apply search filter
    if (search) {
      const searchLower = search.toLowerCase();
      filteredArticles = filteredArticles.filter(
        article =>
          article.title.toLowerCase().includes(searchLower) ||
          article.content.toLowerCase().includes(searchLower) ||
          article.author.toLowerCase().includes(searchLower) ||
          article.tags.some(tag => tag.toLowerCase().includes(searchLower))
      );
    }

    // Sort by creation date (newest first)
    filteredArticles.sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );

    // Apply pagination
    const items = filteredArticles.slice(offset, offset + limit);
    const total = filteredArticles.length;
    const hasMore = offset + limit < total;

    return HttpResponse.json(
      { total, items, offset, limit, hasMore },
      { headers: addRequestIdHeader(requestId) }
    );
  }),

  http.get(`${API_BASE_URL}/articles/:id`, ({ request, params }) => {
    const requestId = getOrGenerateRequestId(request);
    const id = parseInt(params.id as string);

    const article = mockArticles.find(a => a.id === id && a.published);

    if (!article) {
      return HttpResponse.json(
        {
          statusCode: 404,
          message: `Article with ID ${id} not found`,
          error: 'NotFound',
          timestamp: new Date().toISOString(),
          path: `/articles/${id}`,
          requestId,
        },
        {
          status: 404,
          headers: addRequestIdHeader(requestId),
        }
      );
    }

    return HttpResponse.json(article, { headers: addRequestIdHeader(requestId) });
  }),

  http.post(`${API_BASE_URL}/articles`, async ({ request }) => {
    const requestId = getOrGenerateRequestId(request);
    const user = getUserFromAuth(request.headers.get('Authorization'));

    if (!user) {
      return HttpResponse.json(
        {
          statusCode: 401,
          message: 'Access token is required',
          error: 'Unauthorized',
          timestamp: new Date().toISOString(),
          path: '/articles',
          requestId,
        },
        {
          status: 401,
          headers: addRequestIdHeader(requestId),
        }
      );
    }

    try {
      const articleData = (await request.json()) as {
        title: string;
        content: string;
        tags?: string[];
        published?: boolean;
      };

      const newArticle = {
        id: mockArticles.length + 1,
        ...articleData,
        author: user.email,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        tags: articleData.tags || [],
        published: articleData.published !== false,
      };

      mockArticles.push(newArticle);

      return HttpResponse.json(newArticle, {
        status: 201,
        headers: addRequestIdHeader(requestId),
      });
    } catch {
      return HttpResponse.json(
        {
          statusCode: 400,
          message: 'Invalid article data',
          error: 'Bad Request',
          timestamp: new Date().toISOString(),
          path: '/articles',
          requestId,
        },
        {
          status: 400,
          headers: addRequestIdHeader(requestId),
        }
      );
    }
  }),

  // Demo endpoints
  http.get(`${API_BASE_URL}/demo/echo`, ({ request }) => {
    const requestId = getOrGenerateRequestId(request);
    const url = new URL(request.url);
    const x = url.searchParams.get('x') || '';

    return HttpResponse.json({ requestId, x }, { headers: addRequestIdHeader(requestId) });
  }),

  http.get(`${API_BASE_URL}/demo/error`, ({ request }) => {
    const requestId = getOrGenerateRequestId(request);

    return HttpResponse.json(
      {
        statusCode: 500,
        message: 'This is a deliberate error for testing request correlation and logging',
        error: 'InternalServerError',
        timestamp: new Date().toISOString(),
        path: '/demo/error',
        requestId,
      },
      {
        status: 500,
        headers: addRequestIdHeader(requestId),
      }
    );
  }),
];
