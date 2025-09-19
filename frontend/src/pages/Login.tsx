import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../store/auth';

/**
 * Login Page Component
 *
 * Purpose:
 * - Provides simple mock authentication interface
 * - Shows login button to trigger authentication
 * - Handles loading states and error display
 * - Redirects to articles page after successful login
 *
 * Features:
 * - Single "Login (mock)" button as specified
 * - Automatic redirect after login
 * - Error message display
 * - Loading state indication
 * - Uses predefined test credentials
 */
const Login = () => {
  const navigate = useNavigate();
  const { isAuthenticated, isLoading, error, login, clearError } = useAuth();

  // Redirect to articles if already authenticated
  useEffect(() => {
    if (isAuthenticated) {
      navigate('/articles');
    }
  }, [isAuthenticated, navigate]);

  // Clear error on component mount
  useEffect(() => {
    clearError();
  }, [clearError]);

  /**
   * Handle mock login
   * Uses predefined test credentials (admin@example.com / admin123)
   */
  const handleMockLogin = async () => {
    try {
      await login('admin@example.com', 'admin123');
      // Navigation will happen automatically via useEffect above
    } catch (error) {
      // Error handling is managed by the auth store
      console.log('Login error handled by auth store');
    }
  };

  return (
    <div className='login-container'>
      <div className='card' style={{ maxWidth: 400, margin: '40px auto' }}>
        <div className='card-header'>
          <h2 className='card-title'>Authentication Demo</h2>
          <p style={{ fontSize: '0.875rem', color: '#6b7280', margin: 0 }}>
            Click the button below to authenticate with mock credentials
          </p>
        </div>

        <div className='card-content'>
          {/* Error Message */}
          {error && (
            <div className='error mb-4'>
              <strong>Login Failed:</strong> {error}
            </div>
          )}

          {/* Mock Login Button */}
          <button
            type='button'
            className='btn btn-primary'
            style={{ width: '100%', padding: '12px' }}
            onClick={handleMockLogin}
            disabled={isLoading}
          >
            {isLoading ? (
              <>
                <span style={{ marginRight: '8px' }}>⏳</span>
                Logging in...
              </>
            ) : (
              <>
                <span style={{ marginRight: '8px' }}>🔐</span>
                Login (mock)
              </>
            )}
          </button>

          {/* Information about mock credentials */}
          <div
            style={{
              marginTop: '20px',
              padding: '16px',
              backgroundColor: '#f8fafc',
              borderRadius: '6px',
              border: '1px solid #e2e8f0',
            }}
          >
            <h4
              style={{
                fontSize: '0.875rem',
                fontWeight: '600',
                marginBottom: '8px',
                color: '#374151',
              }}
            >
              Demo Credentials
            </h4>
            <div style={{ fontSize: '0.75rem', color: '#6b7280', lineHeight: 1.5 }}>
              <p style={{ margin: '0 0 4px 0' }}>
                <strong>Email:</strong> admin@example.com
              </p>
              <p style={{ margin: '0 0 4px 0' }}>
                <strong>Password:</strong> admin123
              </p>
              <p style={{ margin: '8px 0 0 0', fontSize: '0.7rem', fontStyle: 'italic' }}>
                Other available accounts: user@example.com (user123), test@example.com (test123)
              </p>
            </div>
          </div>

          {/* Development Info */}
          {import.meta.env.DEV && (
            <div
              style={{
                marginTop: '16px',
                padding: '12px',
                backgroundColor: '#fef3c7',
                borderRadius: '6px',
                border: '1px solid #f59e0b',
              }}
            >
              <p style={{ fontSize: '0.75rem', color: '#92400e', margin: 0 }}>
                <strong>Dev Mode:</strong> Authentication will store JWT token in localStorage and
                redirect to /articles
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Features Overview */}
      <div className='card' style={{ maxWidth: 600, margin: '20px auto' }}>
        <div className='card-header'>
          <h3 className='card-title'>Demo Features</h3>
        </div>
        <div className='card-content'>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
              gap: '16px',
            }}
          >
            <div>
              <h4
                style={{
                  fontSize: '0.875rem',
                  fontWeight: '600',
                  marginBottom: '8px',
                  color: '#374151',
                }}
              >
                Backend API
              </h4>
              <ul style={{ fontSize: '0.75rem', color: '#6b7280', margin: 0, paddingLeft: '16px' }}>
                <li>JWT Authentication (1h expiry)</li>
                <li>Request ID correlation</li>
                <li>In-memory caching with TTL</li>
                <li>Idempotency-protected payments</li>
                <li>Article management with search</li>
                <li>Comprehensive error handling</li>
              </ul>
            </div>
            <div>
              <h4
                style={{
                  fontSize: '0.875rem',
                  fontWeight: '600',
                  marginBottom: '8px',
                  color: '#374151',
                }}
              >
                Frontend Features
              </h4>
              <ul style={{ fontSize: '0.75rem', color: '#6b7280', margin: 0, paddingLeft: '16px' }}>
                <li>React 18 + TypeScript</li>
                <li>Zustand state management</li>
                <li>Debounced search with caching</li>
                <li>Offline fallback with localStorage</li>
                <li>Protected article creation</li>
                <li>Request correlation tracking</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;
