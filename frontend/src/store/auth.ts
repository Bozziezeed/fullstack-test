import { create } from 'zustand';
import { authApi, ApiError } from '../lib/api';
import { authStorage } from '../lib/storage';

/**
 * Authentication Store with Zustand
 *
 * Purpose:
 * - Manages authentication state globally
 * - Provides login/logout functionality
 * - Handles token persistence with localStorage
 * - Provides user profile management
 * - Centralized error handling for auth operations
 *
 * Features:
 * - Automatic token persistence
 * - User profile caching
 * - Loading states for UI feedback
 * - Error state management
 * - Automatic initialization from stored data
 */

export interface User {
  id: string;
  email: string;
}

export interface AuthState {
  // State
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;

  // Actions
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
  getProfile: () => Promise<void>;
  clearError: () => void;
  initialize: () => void;
}

/**
 * Create authentication store
 */
export const useAuthStore = create<AuthState>((set, get) => ({
  // Initial state
  user: null,
  isAuthenticated: false,
  isLoading: false,
  error: null,

  /**
   * Login user with email and password
   * - Calls backend API
   * - Stores token and user data
   * - Updates authentication state
   */
  login: async (email: string, password: string) => {
    set({ isLoading: true, error: null });

    try {
      // Call login API
      const { accessToken } = await authApi.login(email, password);

      // Get user profile with the new token
      const userProfile = await authApi.getProfile();

      // Store user data
      authStorage.setUser(userProfile);

      // Update state
      set({
        user: userProfile,
        isAuthenticated: true,
        isLoading: false,
        error: null,
      });

      console.log('✅ Login successful:', userProfile.email);
    } catch (error) {
      console.error('❌ Login failed:', error);

      let errorMessage = 'Login failed';
      if (error instanceof ApiError) {
        errorMessage = error.message || `HTTP ${error.status}: ${error.statusText}`;
      } else if (error instanceof Error) {
        errorMessage = error.message;
      }

      // Clear any existing auth data on login failure
      authStorage.clearAuth();

      set({
        user: null,
        isAuthenticated: false,
        isLoading: false,
        error: errorMessage,
      });
    }
  },

  /**
   * Logout user
   * - Clears stored token and user data
   * - Resets authentication state
   */
  logout: () => {
    console.log('🚪 Logging out user');

    // Clear stored auth data
    authStorage.clearAuth();

    // Reset state
    set({
      user: null,
      isAuthenticated: false,
      isLoading: false,
      error: null,
    });
  },

  /**
   * Get current user profile
   * - Fetches fresh user data from API
   * - Updates stored user data
   */
  getProfile: async () => {
    const { isAuthenticated } = get();

    if (!isAuthenticated && !authStorage.getToken()) {
      return;
    }

    set({ isLoading: true, error: null });

    try {
      const userProfile = await authApi.getProfile();

      // Update stored user data
      authStorage.setUser(userProfile);

      // Update state
      set({
        user: userProfile,
        isAuthenticated: true,
        isLoading: false,
        error: null,
      });
    } catch (error) {
      console.error('❌ Failed to get profile:', error);

      let errorMessage = 'Failed to get user profile';
      if (error instanceof ApiError) {
        if (error.status === 401) {
          // Token expired or invalid - logout user
          get().logout();
          errorMessage = 'Session expired. Please login again.';
        } else {
          errorMessage = error.message || `HTTP ${error.status}: ${error.statusText}`;
        }
      } else if (error instanceof Error) {
        errorMessage = error.message;
      }

      set({
        isLoading: false,
        error: errorMessage,
      });
    }
  },

  /**
   * Clear authentication error
   */
  clearError: () => {
    set({ error: null });
  },

  /**
   * Initialize authentication state from stored data
   * - Called on app startup
   * - Restores user session if token exists
   */
  initialize: () => {
    console.log('🔄 Initializing auth state');

    const token = authStorage.getToken();
    const storedUser = authStorage.getUser();

    if (token && storedUser) {
      console.log('✅ Found stored auth data, restoring session');
      set({
        user: storedUser,
        isAuthenticated: true,
        isLoading: false,
        error: null,
      });

      // Optionally verify token is still valid by fetching profile
      // This happens in the background and will logout if token is invalid
      get().getProfile();
    } else {
      console.log('ℹ️ No stored auth data found');
      set({
        user: null,
        isAuthenticated: false,
        isLoading: false,
        error: null,
      });
    }
  },
}));

/**
 * Auth hook with automatic initialization
 * This ensures the auth store is initialized when first used
 */
let initialized = false;

export const useAuth = () => {
  const authState = useAuthStore();

  // Initialize auth state on first use
  if (!initialized) {
    authState.initialize();
    initialized = true;
  }

  return authState;
};

/**
 * Selector hooks for specific auth state slices
 * These can be used when components only need specific parts of auth state
 */

export const useAuthUser = () => useAuthStore(state => state.user);
export const useIsAuthenticated = () => useAuthStore(state => state.isAuthenticated);
export const useAuthLoading = () => useAuthStore(state => state.isLoading);
export const useAuthError = () => useAuthStore(state => state.error);

/**
 * Auth action hooks
 * These provide access to auth actions without subscribing to state changes
 */
export const useAuthActions = () => ({
  login: useAuthStore(state => state.login),
  logout: useAuthStore(state => state.logout),
  getProfile: useAuthStore(state => state.getProfile),
  clearError: useAuthStore(state => state.clearError),
});
