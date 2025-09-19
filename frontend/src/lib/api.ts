/**
 * API Wrapper for Frontend-Backend Communication
 *
 * Purpose:
 * - Centralized HTTP client with automatic token handling
 * - Request ID generation for correlation tracking
 * - Error handling and response parsing
 * - Base configuration for all API requests
 *
 * Features:
 * - Automatic Authorization header injection
 * - UUID v4 request ID generation
 * - JSON request/response handling
 * - Centralized error handling
 * - TypeScript support for request/response types
 */

import { v4 as uuidv4 } from 'uuid';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000';

/**
 * Generate UUID v4 for request correlation
 * This helps track requests across frontend and backend logs
 */
function generateRequestId(): string {
  return uuidv4();
}

/**
 * Get authentication token from localStorage
 * Returns null if no token is stored
 */
function getAuthToken(): string | null {
  return localStorage.getItem('authToken');
}

/**
 * API Error class for structured error handling
 */
export class ApiError extends Error {
  public status: number;
  public statusText: string;
  public data?: any;
  public requestId?: string;

  constructor(message: string, status: number, statusText: string, data?: any, requestId?: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.statusText = statusText;
    this.data = data;
    this.requestId = requestId;
  }
}

/**
 * API request configuration
 */
interface ApiRequestOptions extends Omit<RequestInit, 'body'> {
  body?: any;
  params?: Record<string, string | number | boolean>;
}

/**
 * Build URL with query parameters
 */
function buildUrl(endpoint: string, params?: Record<string, string | number | boolean>): string {
  const url = new URL(endpoint.startsWith('/') ? endpoint.slice(1) : endpoint, API_BASE_URL);

  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        url.searchParams.append(key, String(value));
      }
    });
  }

  return url.toString();
}

/**
 * Core API request function
 */
async function apiRequest<T = any>(endpoint: string, options: ApiRequestOptions = {}): Promise<T> {
  const { body, params, headers = {}, ...fetchOptions } = options;

  // Generate request ID for correlation
  const requestId = generateRequestId();

  // Get authentication token
  const authToken = getAuthToken();

  // Build request headers
  const requestHeaders: Record<string, string> = {
    'Content-Type': 'application/json',
    'x-request-id': requestId,
    ...(headers as Record<string, string>),
  };

  // Add Authorization header if token exists
  if (authToken) {
    requestHeaders.Authorization = `Bearer ${authToken}`;
  }

  // Build full URL with query parameters
  const url = buildUrl(endpoint, params);

  // Log request in development
  if (import.meta.env.DEV && import.meta.env.VITE_LOG_REQUESTS) {
    console.log(`🚀 API Request [${requestId}]:`, {
      method: fetchOptions.method || 'GET',
      url,
      headers: requestHeaders,
      body: body ? JSON.stringify(body) : undefined,
    });
  }

  try {
    const response = await fetch(url, {
      ...fetchOptions,
      headers: requestHeaders,
      body: body ? JSON.stringify(body) : null,
    });

    // Get response request ID for correlation
    const responseRequestId = response.headers.get('x-request-id') || requestId;

    // Parse response data
    let data: any;
    const contentType = response.headers.get('content-type');
    if (contentType && contentType.includes('application/json')) {
      data = await response.json();
    } else {
      data = await response.text();
    }

    // Log response in development
    if (import.meta.env.DEV && import.meta.env.VITE_LOG_REQUESTS) {
      console.log(`✅ API Response [${responseRequestId}]:`, {
        status: response.status,
        statusText: response.statusText,
        data,
      });
    }

    // Handle HTTP errors
    if (!response.ok) {
      const errorMessage = data?.message || `HTTP ${response.status}: ${response.statusText}`;
      throw new ApiError(
        errorMessage,
        response.status,
        response.statusText,
        data,
        responseRequestId
      );
    }

    return data;
  } catch (error) {
    // Re-throw ApiError as-is
    if (error instanceof ApiError) {
      throw error;
    }

    // Handle network errors and other exceptions
    console.error(`❌ API Error [${requestId}]:`, error);
    throw new ApiError(
      'Network error or server unavailable',
      0,
      'Network Error',
      undefined,
      requestId
    );
  }
}

/**
 * HTTP method shortcuts
 */
export const api = {
  /**
   * GET request
   */
  get: <T = any>(endpoint: string, params?: Record<string, string | number | boolean>) =>
    apiRequest<T>(endpoint, { method: 'GET', ...(params && { params }) }),

  /**
   * POST request
   */
  post: <T = any>(endpoint: string, body?: any, options?: Omit<ApiRequestOptions, 'body'>) =>
    apiRequest<T>(endpoint, { method: 'POST', body, ...options }),

  /**
   * PUT request
   */
  put: <T = any>(endpoint: string, body?: any, options?: Omit<ApiRequestOptions, 'body'>) =>
    apiRequest<T>(endpoint, { method: 'PUT', body, ...options }),

  /**
   * DELETE request
   */
  delete: <T = any>(endpoint: string, options?: ApiRequestOptions) =>
    apiRequest<T>(endpoint, { method: 'DELETE', ...options }),

  /**
   * PATCH request
   */
  patch: <T = any>(endpoint: string, body?: any, options?: Omit<ApiRequestOptions, 'body'>) =>
    apiRequest<T>(endpoint, { method: 'PATCH', body, ...options }),
};

/**
 * Authentication API endpoints
 */
export const authApi = {
  /**
   * Login user and store token
   */
  login: async (email: string, password: string): Promise<{ accessToken: string }> => {
    const response = await api.post<{ accessToken: string }>('/auth/login', {
      email,
      password,
    });

    // Store token in localStorage for automatic inclusion in future requests
    localStorage.setItem('authToken', response.accessToken);

    return response;
  },

  /**
   * Get current user profile
   */
  getProfile: () => api.get<{ id: string; email: string }>('/auth/profile'),

  /**
   * Logout user (clear token)
   */
  logout: () => {
    localStorage.removeItem('authToken');
  },

  /**
   * Check if user is authenticated
   */
  isAuthenticated: (): boolean => {
    return !!getAuthToken();
  },
};

/**
 * Articles API endpoints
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

export interface PaginatedArticles {
  total: number;
  items: Article[];
  offset: number;
  limit: number;
  hasMore: boolean;
}

export interface CreateArticleRequest {
  title: string;
  content: string;
  tags?: string[];
  published?: boolean;
}

export const articlesApi = {
  /**
   * Get paginated articles with optional search
   */
  getArticles: (params?: {
    offset?: number;
    limit?: number;
    q?: string;
  }): Promise<PaginatedArticles> => api.get('/articles', params),

  /**
   * Get single article by ID
   */
  getArticle: (id: number): Promise<Article> => api.get(`/articles/${id}`),

  /**
   * Create new article (protected)
   */
  createArticle: (article: CreateArticleRequest): Promise<Article> =>
    api.post('/articles', article),
};

/**
 * Demo API endpoints for testing
 */
export const demoApi = {
  /**
   * Echo request for testing request correlation
   */
  echo: (x?: string): Promise<{ requestId: string; x: string }> =>
    api.get('/demo/echo', x ? { x } : undefined),

  /**
   * Trigger error for testing error handling
   */
  triggerError: (): Promise<never> => api.get('/demo/error'),

  /**
   * Get cached random value
   */
  getRandom: (q?: string): Promise<{ q: string; value: number; hits: number }> =>
    api.get('/demo/random', q ? { q } : undefined),
};
