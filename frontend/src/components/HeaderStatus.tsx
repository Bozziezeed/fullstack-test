import { useAuth } from '../store/auth';

/**
 * Header Status Component
 *
 * Purpose:
 * - Displays authentication status in the header
 * - Shows user email when logged in
 * - Provides logout functionality
 * - Shows login status indicator
 *
 * Features:
 * - Real-time auth state updates
 * - User-friendly status indicators
 * - Logout button when authenticated
 * - Responsive design for mobile
 */
const HeaderStatus = () => {
  const { user, isAuthenticated, isLoading, logout } = useAuth();

  /**
   * Handle logout action
   */
  const handleLogout = () => {
    logout();
    // Navigation to login page will happen automatically via App routing
  };

  if (isLoading) {
    return (
      <div className='header-status'>
        <div className='status-indicator' style={{ backgroundColor: '#fef3c7', color: '#92400e' }}>
          <span>⏳</span>
          <span>Checking auth...</span>
        </div>
      </div>
    );
  }

  return (
    <div className='header-status'>
      {isAuthenticated && user ? (
        // Authenticated state
        <>
          <div className='status-indicator logged-in'>
            <span>✅</span>
            <span>Logged in</span>
          </div>

          <div style={{ fontSize: '0.875rem', color: '#4b5563' }}>{user.email}</div>

          <button
            type='button'
            className='btn btn-outline'
            style={{ fontSize: '0.75rem', padding: '4px 12px' }}
            onClick={handleLogout}
            title='Logout'
          >
            Logout
          </button>
        </>
      ) : (
        // Not authenticated state
        <>
          <div className='status-indicator logged-out'>
            <span>❌</span>
            <span>Not logged in</span>
          </div>

          <div style={{ fontSize: '0.75rem', color: '#6b7280' }}>Visit home to login</div>
        </>
      )}
    </div>
  );
};

export default HeaderStatus;
