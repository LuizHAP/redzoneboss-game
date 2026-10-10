/**
 * MSW Server Configuration
 *
 * Sets up the Mock Service Worker server for testing.
 */

import { setupServer } from 'msw/node';

import { handlers } from './handlers';

// Create the server with default handlers
export const server = setupServer(...handlers);
