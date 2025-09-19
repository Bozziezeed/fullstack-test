import { Routes, Route } from 'react-router-dom';
import ArticleList from '../components/ArticleList';
import ArticleDetail from '../components/ArticleDetail';

/**
 * Articles Page with Nested Routing
 *
 * Purpose:
 * - Provides routing for articles list and detail views
 * - Handles nested routes (/articles and /articles/:id)
 * - Acts as layout container for article-related components
 *
 * Routes:
 * - /articles (default) - Shows article list with search
 * - /articles/:id - Shows individual article detail
 */
const Articles = () => {
  return (
    <div className='articles-container'>
      <Routes>
        {/* Article list with search - default route */}
        <Route path='/' element={<ArticleList />} />

        {/* Individual article detail */}
        <Route path='/:id' element={<ArticleDetail />} />
      </Routes>
    </div>
  );
};

export default Articles;
