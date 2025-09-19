import { setupServer } from 'msw/node';
import { handlers } from './handlers';

/**
 * MSW Server Setup for Node.js (Testing)
 *
 * Purpose:
 * - Provides API mocking for Node.js test environment
 * - Used by Vitest tests to mock HTTP requests
 * - Ensures consistent API responses during testing
 *
 * Usage:
 * - Automatically started in test setup
 * - Provides same handlers as browser version
 * - Supports test-specific handler overrides
 */

// This configures a request mocking server for Node.js testing
export const server = setupServer(...handlers);
