import { setupWorker } from 'msw/browser';
import { handlers } from './handlers';

/**
 * MSW Browser Setup for Development
 *
 * Purpose:
 * - Provides API mocking for browser development environment
 * - Intercepts HTTP requests and returns mock responses
 * - Enables frontend development without backend dependency
 *
 * Usage:
 * - Automatically started in development mode (main.tsx)
 * - Provides realistic API simulation
 * - Can be disabled by setting MSW environment variables
 */

// This configures a service worker for request interception in the browser
export const worker = setupWorker(...handlers);
