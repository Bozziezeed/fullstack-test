import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { articlesApi, Article, ApiError } from '../lib/api';
import { articlesCache } from '../lib/storage';
import { useAuth } from '../store/auth';

/**
 * Article List Component with Search and Pagination
 *
 * Purpose:
 * - Displays paginated list of articles
 * - Provides debounced search functionality
 * - Handles offline fallback with cached data
 * - Shows loading states and error handling
 * - Provides protected article creation
 *
 * Features:
 * - ~400ms search debouncing as specified
 * - Offline fallback with "(cached)" indicator
 * - Pagination with load more functionality
 * - Protected "Create Dummy Article" button
 * - Real-time search with URL parameter sync
 */
const ArticleList = () => {
  const { isAuthenticated } = useAuth();

  // State management
  const [articles, setArticles] = useState<Article[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isOffline, setIsOffline] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [offset, setOffset] = useState(0);
  const [createMessage, setCreateMessage] = useState<string | null>(null);

  const LIMIT = 20; // Items per page

  /**
   * Fetch articles from API with caching
   */
  const fetchArticles = useCallback(
    async (searchTerm: string = '', currentOffset: number = 0, append: boolean = false) => {
      const loadingState = currentOffset === 0 ? setIsLoading : () => {};
      const searchingState = searchTerm ? setIsSearching : () => {};

      try {
        loadingState(true);
        searchingState(true);
        setError(null);
        setIsOffline(false);

        const params = {
          offset: currentOffset,
          limit: LIMIT,
          ...(searchTerm && { q: searchTerm }),
        };

        // Check cache first for the exact same search
        const cachedArticles = articlesCache.getArticlesList(params);
        if (cachedArticles && !append) {
          console.log('📦 Using cached articles');
          setArticles(cachedArticles);
          setHasMore(cachedArticles.length === LIMIT);
          loadingState(false);
          searchingState(false);
          return;
        }

        // Fetch from API
        const response = await articlesApi.getArticles(params);

        // Cache the results
        articlesCache.setArticlesList(response.items, params);

        // Update state
        if (append) {
          setArticles(prev => [...prev, ...response.items]);
        } else {
          setArticles(response.items);
        }

        setHasMore(response.hasMore);
        setOffset(currentOffset + response.items.length);

        loadingState(false);
        searchingState(false);
      } catch (err) {
        console.error('❌ Failed to fetch articles:', err);

        // Try offline fallback
        const offlineArticles = articlesCache.getOfflineArticles();
        if (offlineArticles && !append && currentOffset === 0) {
          console.log('📱 Using offline cached articles');
          setArticles(offlineArticles);
          setIsOffline(true);
          setHasMore(false);
        } else {
          setError(
            err instanceof ApiError
              ? `Failed to load articles: ${err.message}`
              : 'Failed to load articles. Please check your connection.'
          );
          if (!append) {
            setArticles([]);
          }
        }

        loadingState(false);
        searchingState(false);
      }
    },
    []
  );

  /**
   * Debounced search effect
   * Waits ~400ms after user stops typing before searching
   */
  useEffect(() => {
    const timeoutId = setTimeout(() => {
      setOffset(0);
      fetchArticles(searchQuery, 0, false);
    }, 400);

    return () => clearTimeout(timeoutId);
  }, [searchQuery, fetchArticles]);

  /**
   * Initial load
   */
  useEffect(() => {
    fetchArticles();
  }, [fetchArticles]);

  /**
   * Handle search input change
   */
  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchQuery(e.target.value);
  };

  /**
   * Load more articles (pagination)
   */
  const handleLoadMore = () => {
    if (!isLoading && hasMore) {
      fetchArticles(searchQuery, offset, true);
    }
  };

  /**
   * Create dummy article (protected action)
   */
  const handleCreateArticle = async () => {
    if (!isAuthenticated) {
      setCreateMessage('Please login before performing this action.');
      setTimeout(() => setCreateMessage(null), 5000);
      return;
    }

    try {
      setCreateMessage(null);
      const newArticle = await articlesApi.createArticle({
        title: `New Article ${Date.now()}`,
        content: `This is a test article created at ${new Date().toLocaleString()}. This demonstrates the protected article creation functionality.

## Features Demonstrated

- Protected endpoint requiring JWT authentication
- Real-time article creation
- Automatic content generation
- Integration with existing article list

The article was created successfully and should appear in the list after refresh.`,
        tags: ['demo', 'test', 'protected'],
        published: true,
      });

      setCreateMessage(`✅ Article "${newArticle.title}" created successfully!`);

      // Clear cache to force refresh
      articlesCache.clearArticlesCache();

      // Refresh article list
      setOffset(0);
      fetchArticles(searchQuery, 0, false);

      // Clear message after 5 seconds
      setTimeout(() => setCreateMessage(null), 5000);
    } catch (err) {
      console.error('❌ Failed to create article:', err);

      if (err instanceof ApiError && err.status === 401) {
        setCreateMessage('❌ Please login before performing this action.');
      } else {
        setCreateMessage('❌ Failed to create article. Please try again.');
      }

      setTimeout(() => setCreateMessage(null), 5000);
    }
  };

  return (
    <div className='article-list-container'>
      {/* Header with title and actions */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '24px',
        }}
      >
        <div>
          <h1 style={{ margin: '0 0 8px 0', fontSize: '1.75rem', fontWeight: '700' }}>
            Articles
            {isOffline && <span className='cached-indicator'>📱 cached</span>}
          </h1>
          <p style={{ margin: 0, color: '#6b7280', fontSize: '0.875rem' }}>
            Browse and search through our article collection
          </p>
        </div>

        {/* Protected Create Article Button */}
        <button
          type='button'
          className={`btn ${isAuthenticated ? 'btn-primary' : 'btn-outline'}`}
          onClick={handleCreateArticle}
        >
          {isAuthenticated ? '➕ Create Dummy Article' : '🔒 Create Article (Login Required)'}
        </button>
      </div>

      {/* Create article feedback message */}
      {createMessage && (
        <div className={`mb-4 ${createMessage.includes('✅') ? 'success' : 'error'}`}>
          {createMessage}
        </div>
      )}

      {/* Search Input */}
      <div className='search-input'>
        <div className='search-icon'>🔍</div>
        <input
          type='text'
          className='form-input'
          placeholder='Search articles by title, content, author, or tags...'
          value={searchQuery}
          onChange={handleSearchChange}
        />
        {isSearching && (
          <div
            style={{
              position: 'absolute',
              right: '12px',
              top: '50%',
              transform: 'translateY(-50%)',
              fontSize: '0.875rem',
              color: '#6b7280',
            }}
          >
            ⏳ Searching...
          </div>
        )}
      </div>

      {/* Error Message */}
      {error && (
        <div className='error mb-4'>
          {error}
          {articlesCache.hasOfflineArticles() && (
            <button
              type='button'
              className='btn btn-outline'
              style={{ marginLeft: '12px', fontSize: '0.75rem', padding: '4px 8px' }}
              onClick={() => {
                const offline = articlesCache.getOfflineArticles();
                if (offline) {
                  setArticles(offline);
                  setIsOffline(true);
                  setError(null);
                  setHasMore(false);
                }
              }}
            >
              📱 Show Cached Articles
            </button>
          )}
        </div>
      )}

      {/* Loading State */}
      {isLoading && articles.length === 0 && (
        <div className='loading'>
          <span style={{ marginRight: '8px' }}>⏳</span>
          Loading articles...
        </div>
      )}

      {/* Articles List */}
      {articles.length > 0 && (
        <div className='article-list'>
          {articles.map((article, index) => (
            <Link
              key={`${article.id}-${index}`}
              to={`/articles/${article.id}`}
              className='article-item'
              style={{ textDecoration: 'none', color: 'inherit' }}
            >
              <h3 className='article-item-title'>{article.title}</h3>

              <div className='article-item-meta'>
                <span>👤 {article.author}</span>
                <span>📅 {new Date(article.createdAt).toLocaleDateString()}</span>
                <span>🏷️ {article.tags?.length || 0} tags</span>
              </div>

              <p className='article-item-excerpt'>
                {article.content.length > 150
                  ? `${article.content.substring(0, 150)}...`
                  : article.content}
              </p>

              {(article.tags?.length || 0) > 0 && (
                <div className='article-tags'>
                  {article.tags?.slice(0, 3).map((tag, tagIndex) => (
                    <span key={tagIndex} className='article-tag'>
                      {tag}
                    </span>
                  ))}
                  {(article.tags?.length || 0) > 3 && (
                    <span className='article-tag'>+{(article.tags?.length || 0) - 3} more</span>
                  )}
                </div>
              )}
            </Link>
          ))}
        </div>
      )}

      {/* No Articles Message */}
      {!isLoading && articles.length === 0 && !error && (
        <div className='text-center' style={{ padding: '40px', color: '#6b7280' }}>
          <div style={{ fontSize: '3rem', marginBottom: '16px' }}>📄</div>
          <h3 style={{ margin: '0 0 8px 0', fontSize: '1.25rem', color: '#374151' }}>
            {searchQuery ? 'No articles found' : 'No articles available'}
          </h3>
          <p style={{ margin: 0, fontSize: '0.875rem' }}>
            {searchQuery
              ? `Try adjusting your search terms: "${searchQuery}"`
              : 'Check back later for new content'}
          </p>
        </div>
      )}

      {/* Load More Button */}
      {!isOffline && hasMore && articles.length > 0 && (
        <div className='text-center' style={{ marginTop: '32px' }}>
          <button
            type='button'
            className='btn btn-outline'
            onClick={handleLoadMore}
            disabled={isLoading}
          >
            {isLoading ? (
              <>
                <span style={{ marginRight: '8px' }}>⏳</span>
                Loading more...
              </>
            ) : (
              <>
                <span style={{ marginRight: '8px' }}>📄</span>
                Load More Articles
              </>
            )}
          </button>
        </div>
      )}

      {/* Development Info */}
      {import.meta.env.DEV && (
        <div
          style={{
            marginTop: '32px',
            padding: '16px',
            backgroundColor: '#f0fdf4',
            border: '1px solid #bbf7d0',
            borderRadius: '6px',
            fontSize: '0.75rem',
            color: '#166534',
          }}
        >
          <strong>Dev Info:</strong> Search debounce: ~400ms | Cache TTL: 5min | Articles cached:{' '}
          {articlesCache.hasOfflineArticles() ? '✅' : '❌'} | Current query: "
          {searchQuery || 'none'}" | Offline mode: {isOffline ? '📱' : '🌐'}
        </div>
      )}
    </div>
  );
};

export default ArticleList;
