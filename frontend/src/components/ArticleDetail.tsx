import { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { articlesApi, Article, ApiError } from '../lib/api';
import { articlesCache } from '../lib/storage';

/**
 * Article Detail Component
 *
 * Purpose:
 * - Displays full article content with metadata
 * - Handles article loading and error states
 * - Provides navigation back to article list
 * - Shows article content in a readable format
 *
 * Features:
 * - URL parameter-based article loading
 * - Error handling for missing articles
 * - Loading state management
 * - Cached article support
 * - Responsive content display
 * - Navigation breadcrumbs
 */
const ArticleDetail = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  // State management
  const [article, setArticle] = useState<Article | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  /**
   * Fetch article by ID
   */
  useEffect(() => {
    const fetchArticle = async () => {
      if (!id || isNaN(Number(id))) {
        setError('Invalid article ID');
        setIsLoading(false);
        return;
      }

      const articleId = Number(id);

      try {
        setIsLoading(true);
        setError(null);

        // Check cache first
        const cachedArticle = articlesCache.getArticleDetail(articleId);
        if (cachedArticle) {
          console.log('📦 Using cached article details');
          setArticle(cachedArticle);
          setIsLoading(false);
          return;
        }

        // Fetch from API
        const fetchedArticle = await articlesApi.getArticle(articleId);

        // Cache the article
        articlesCache.setArticleDetail(articleId, fetchedArticle);

        setArticle(fetchedArticle);
        setIsLoading(false);
      } catch (err) {
        console.error('❌ Failed to fetch article:', err);

        let errorMessage = 'Failed to load article';
        if (err instanceof ApiError) {
          if (err.status === 404) {
            errorMessage = 'Article not found';
          } else {
            errorMessage = `Failed to load article: ${err.message}`;
          }
        }

        setError(errorMessage);
        setIsLoading(false);
      }
    };

    fetchArticle();
  }, [id]);

  /**
   * Handle back navigation
   */
  const handleBackClick = () => {
    // Go back to articles list
    navigate('/articles');
  };

  /**
   * Format article content for display
   * Converts simple markdown-like formatting to HTML
   */
  const formatContent = (content: string) => {
    return content.split('\n').map((paragraph, index) => {
      // Handle headers
      if (paragraph.startsWith('## ')) {
        return (
          <h2
            key={index}
            style={{
              fontSize: '1.5rem',
              fontWeight: '600',
              margin: '24px 0 12px 0',
              color: '#1e293b',
            }}
          >
            {paragraph.replace('## ', '')}
          </h2>
        );
      }

      // Handle empty lines
      if (paragraph.trim() === '') {
        return <br key={index} />;
      }

      // Handle list items
      if (paragraph.trim().startsWith('- ')) {
        return (
          <li
            key={index}
            style={{
              margin: '4px 0',
              color: '#4b5563',
              lineHeight: 1.6,
            }}
          >
            {paragraph.replace('- ', '')}
          </li>
        );
      }

      // Handle numbered lists
      if (/^\d+\./.test(paragraph.trim())) {
        return (
          <li
            key={index}
            style={{
              margin: '4px 0',
              color: '#4b5563',
              lineHeight: 1.6,
            }}
          >
            {paragraph.replace(/^\d+\.\s*/, '')}
          </li>
        );
      }

      // Regular paragraphs
      return (
        <p
          key={index}
          style={{
            margin: '16px 0',
            color: '#374151',
            lineHeight: 1.7,
          }}
        >
          {paragraph}
        </p>
      );
    });
  };

  // Loading state
  if (isLoading) {
    return (
      <div className='article-detail-container'>
        <div className='mb-4'>
          <Link to='/articles' className='btn btn-outline'>
            ← Back to Articles
          </Link>
        </div>

        <div className='loading' style={{ minHeight: '200px' }}>
          <span style={{ marginRight: '8px' }}>⏳</span>
          Loading article...
        </div>
      </div>
    );
  }

  // Error state
  if (error || !article) {
    return (
      <div className='article-detail-container'>
        <div className='mb-4'>
          <Link to='/articles' className='btn btn-outline'>
            ← Back to Articles
          </Link>
        </div>

        <div className='card'>
          <div className='card-content text-center' style={{ padding: '40px' }}>
            <div style={{ fontSize: '3rem', marginBottom: '16px' }}>❌</div>
            <h2 style={{ margin: '0 0 8px 0', fontSize: '1.5rem', color: '#374151' }}>
              {error === 'Article not found' ? 'Article Not Found' : 'Error Loading Article'}
            </h2>
            <p style={{ margin: '0 0 24px 0', color: '#6b7280', fontSize: '0.875rem' }}>
              {error || 'The article could not be loaded. Please try again later.'}
            </p>
            <button
              type='button'
              className='btn btn-primary'
              onClick={() => window.location.reload()}
            >
              🔄 Try Again
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Success state - render article
  return (
    <div className='article-detail-container'>
      {/* Navigation */}
      <div className='mb-4' style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
        <button type='button' className='btn btn-outline' onClick={handleBackClick}>
          ← Back to Articles
        </button>

        <div style={{ fontSize: '0.875rem', color: '#6b7280' }}>
          <Link to='/articles' style={{ color: '#3b82f6', textDecoration: 'none' }}>
            Articles
          </Link>
          <span style={{ margin: '0 8px' }}>/</span>
          <span>Article #{article.id}</span>
        </div>
      </div>

      {/* Article Content */}
      <article className='card'>
        {/* Article Header */}
        <div className='card-header'>
          <h1
            style={{
              margin: '0 0 16px 0',
              fontSize: '2rem',
              fontWeight: '700',
              lineHeight: 1.3,
              color: '#1e293b',
            }}
          >
            {article.title}
          </h1>

          {/* Article Metadata */}
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              gap: '16px',
              fontSize: '0.875rem',
              color: '#6b7280',
              borderBottom: '1px solid #e5e7eb',
              paddingBottom: '16px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
              <span>👤</span>
              <strong>Author:</strong> {article.author}
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
              <span>📅</span>
              <strong>Created:</strong> {new Date(article.createdAt).toLocaleDateString()}
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
              <span>📝</span>
              <strong>Updated:</strong> {new Date(article.updatedAt).toLocaleDateString()}
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
              <span>🔖</span>
              <strong>Status:</strong> {article.published ? 'Published' : 'Draft'}
            </div>
          </div>

          {/* Article Tags */}
          {article.tags.length > 0 && (
            <div style={{ marginTop: '16px' }}>
              <div style={{ fontSize: '0.875rem', marginBottom: '8px', color: '#374151' }}>
                <strong>Tags:</strong>
              </div>
              <div className='article-tags'>
                {article.tags.map((tag, index) => (
                  <span key={index} className='article-tag'>
                    {tag}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Article Body */}
        <div className='card-content'>
          <div
            style={{
              fontSize: '1rem',
              maxWidth: 'none',
            }}
          >
            {formatContent(article.content)}
          </div>
        </div>
      </article>

      {/* Related Actions */}
      <div
        style={{
          marginTop: '24px',
          padding: '16px',
          backgroundColor: '#f8fafc',
          borderRadius: '8px',
          border: '1px solid #e2e8f0',
        }}
      >
        <h3 style={{ margin: '0 0 12px 0', fontSize: '1rem', fontWeight: '600', color: '#374151' }}>
          More Actions
        </h3>
        <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
          <Link to='/articles' className='btn btn-outline'>
            📋 Browse All Articles
          </Link>
          <button type='button' className='btn btn-outline' onClick={() => window.print()}>
            🖨️ Print Article
          </button>
          <button
            type='button'
            className='btn btn-outline'
            onClick={() => {
              const url = window.location.href;
              navigator.clipboard?.writeText(url);
              alert('Article URL copied to clipboard!');
            }}
          >
            🔗 Share Link
          </button>
        </div>
      </div>

      {/* Development Info */}
      {import.meta.env.DEV && (
        <div
          style={{
            marginTop: '24px',
            padding: '16px',
            backgroundColor: '#f0fdf4',
            border: '1px solid #bbf7d0',
            borderRadius: '6px',
            fontSize: '0.75rem',
            color: '#166534',
          }}
        >
          <strong>Dev Info:</strong> Article ID: {article.id} | Cached:
          {articlesCache.getArticleDetail(article.id) ? ' ✅' : ' ❌'} | Published:{' '}
          {article.published ? '✅' : '❌'}
        </div>
      )}
    </div>
  );
};

export default ArticleDetail;
