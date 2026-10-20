/**
 * MSW Server Configuration
 *
 * The game reads on its pages and changes through Server Actions, so it makes no request a test
 * serves by default: any request a test does not serve fails it.
 */

import { setupServer } from 'msw/node';

export const server = setupServer();
