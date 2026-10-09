import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { corsOrigin } from './corsOrigin';

function isAllowed(origin: string | undefined): boolean {
  let allowed = false;
  corsOrigin(origin, (error, allow) => {
    allowed = error === null && allow === true;
  });
  return allowed;
}

describe('corsOrigin', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  describe('with allowed origins configured', () => {
    beforeEach(() => {
      vi.stubEnv('NODE_ENV', 'production');
      vi.stubEnv('CORS_ORIGIN', 'https://app.example.test, https://www.example.test');
    });

    it("lets a request without an Origin through, as a host's health check sends", () => {
      expect(isAllowed(undefined)).toBe(true);
    });

    it('lets an allowed origin through', () => {
      expect(isAllowed('https://www.example.test')).toBe(true);
    });

    it('refuses any other origin', () => {
      expect(isAllowed('https://other.example.test')).toBe(false);
    });
  });

  describe('in development without a list', () => {
    beforeEach(() => {
      vi.stubEnv('NODE_ENV', 'development');
      vi.stubEnv('CORS_ORIGIN', '');
    });

    it('lets a request without an Origin through, as curl sends', () => {
      expect(isAllowed(undefined)).toBe(true);
    });

    it('lets the local frontend through', () => {
      expect(isAllowed('http://localhost:5173')).toBe(true);
    });

    it('refuses an outside origin', () => {
      expect(isAllowed('https://other.example.test')).toBe(false);
    });
  });
});
