import { Routes, Route } from 'react-router-dom';
import HeaderStatus from './components/HeaderStatus';
import Login from './pages/Login';
import Articles from './pages/Articles';

/**
 * Main App Component
 *
 * Purpose:
 * - Provides routing structure for the application
 * - Includes global header with authentication status
 * - Manages main layout and navigation
 *
 * Routes:
 * - / (Login page)
 * - /articles (Articles listing and detail views)
 */
function App() {
  return (
    <div className='app'>
      {/* Global header with auth status */}
      <header className='header'>
        <div className='header-content'>
          <h1>Fullstack Test Demo</h1>
          <HeaderStatus />
        </div>
      </header>

      {/* Main content area */}
      <main className='main-content'>
        <Routes>
          <Route path='/' element={<Login />} />
          <Route path='/articles/*' element={<Articles />} />
        </Routes>
      </main>
    </div>
  );
}

export default App;
