import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { config, proxy } from './proxy';

let open = false;
let demoOpen = false;

vi.mock('@/lib/demoAvailability', () => ({
  isDemoOpen: () => Promise.resolve(demoOpen),
}));

vi.mock('@/lib/gameAvailability', () => ({
  isGameOpen: () => Promise.resolve(open),
}));

const LIVE_CARD = 'k3Vx9_aB-0zQwErTyUiq2L';
const seasonCardExists = vi.fn(
  async (cardId: string): Promise<boolean | null> => cardId === LIVE_CARD
);
vi.mock('@game/server/data/seasonCard/seasonCardExists', () => ({
  seasonCardExists: (cardId: string) => seasonCardExists(cardId),
}));

function requestTo(path: string, cookie?: string) {
  return new NextRequest(new URL(path, 'http://localhost:3000'), {
    ...(cookie === undefined ? {} : { headers: { cookie } }),
  });
}

describe('proxy', () => {
  beforeEach(() => {
    open = false;
    demoOpen = false;
    seasonCardExists.mockClear();
    seasonCardExists.mockImplementation(async (cardId: string) => cardId === LIVE_CARD);
  });

  it('covers the game entry and every game address', () => {
    expect(config.matcher).toEqual([
      '/play',
      '/play/:path*',
      '/admin',
      '/admin/:path*',
      '/card/:cardId',
      '/demo',
    ]);
  });

  it('leaves the public coach ranking outside, so it opens while the game is closed', () => {
    expect(config.matcher.some((entry) => entry.startsWith('/ranking'))).toBe(false);
  });

  describe('the demo page', () => {
    it('answers a true 404 for a visitor without a session while the demo is closed', async () => {
      const response = await proxy(requestTo('/demo'));

      expect(response.status).toBe(404);
      expect(response.headers.get('x-middleware-rewrite')).toBe('http://localhost:3000/404');
    });

    it('lets a demo step through while the demo is closed, so it answers the closed message', async () => {
      const response = await proxy(
        new NextRequest(new URL('/demo', 'http://localhost:3000'), {
          method: 'POST',
          headers: { 'next-action': '7f3a' },
        })
      );

      expect(response.headers.get('x-middleware-next')).toBe('1');
      expect(response.headers.get('x-nextjs-action-not-found')).toBeNull();
    });

    it('passes when the demo is open, whatever the game flag says', async () => {
      demoOpen = true;
      open = false;

      const response = await proxy(requestTo('/demo'));

      expect(response.headers.get('x-middleware-next')).toBe('1');
      expect(response.headers.get('x-middleware-rewrite')).toBeNull();
    });

    it('passes a visitor with a session while the demo is closed, for the page to decide', async () => {
      const response = await proxy(requestTo('/demo', 'sb-abc-auth-token=x'));

      expect(response.headers.get('x-middleware-next')).toBe('1');
    });

    it('stays closed while the game is open if the demo is closed', async () => {
      open = true;

      expect((await proxy(requestTo('/demo'))).status).toBe(404);
    });
  });

  it.each(['/play', '/play/roster', '/play/game/abc', '/play/about'])(
    'answers %s with the maintenance page while the game is closed',
    async (path) => {
      const response = await proxy(requestTo(path));

      expect(response.headers.get('x-middleware-rewrite')).toBe(
        'http://localhost:3000/maintenance'
      );
      expect(response.status).toBe(503);
    }
  );

  it('answers a Server Action as one the server does not know while the game is closed', async () => {
    const response = await proxy(
      new NextRequest(new URL('/play/profile', 'http://localhost:3000'), {
        method: 'POST',
        headers: { 'next-action': '7f3a' },
      })
    );

    expect(response.status).toBe(404);
    expect(response.headers.get('x-nextjs-action-not-found')).toBe('1');
    expect(response.headers.get('x-middleware-rewrite')).toBeNull();
  });

  // The invited sign up and sign in while the game is closed to the public.
  it.each([
    '/play/login',
    '/play/signup',
    '/play/forgot-password',
    '/play/reset-password',
    '/play/auth/callback',
    '/play/auth/confirm',
  ])('lets %s through while the game is closed', async (path) => {
    const response = await proxy(requestTo(path));

    expect(response.headers.get('x-middleware-next')).toBe('1');
  });

  it('lets a signed-in request through while the game is closed, for the server to check its invite', async () => {
    const signedIn = await proxy(
      requestTo('/play/roster', 'sb-127-auth-token.0=base64-abc; sb-127-auth-token.1=def')
    );
    const otherCookie = await proxy(requestTo('/play/roster', 'theme=dark'));

    expect(signedIn.headers.get('x-middleware-next')).toBe('1');
    expect(otherCookie.status).toBe(503);
  });

  it.each(['/admin', '/admin/invites'])(
    'answers %s with the not-found page without a session, whatever the flag',
    async (path) => {
      open = true;

      const response = await proxy(requestTo(path));

      expect(response.headers.get('x-middleware-rewrite')).toBe('http://localhost:3000/404');
      expect(response.status).toBe(404);
    }
  );

  it('lets a signed-in request to /admin through while the game is closed, for the page to check', async () => {
    const response = await proxy(requestTo('/admin/invites', 'sb-127-auth-token=base64-abc'));

    expect(response.headers.get('x-middleware-next')).toBe('1');
  });

  it('lets the request through while the game is open', async () => {
    open = true;

    const response = await proxy(requestTo('/play/roster'));

    expect(response.headers.get('x-middleware-next')).toBe('1');
    expect(response.headers.get('x-middleware-rewrite')).toBeNull();
  });

  describe("a season card's page", () => {
    it('opens a live card without a session while the game is closed', async () => {
      const response = await proxy(requestTo(`/card/${LIVE_CARD}`));

      expect(response.headers.get('x-middleware-next')).toBe('1');
      expect(response.headers.get('x-middleware-rewrite')).toBeNull();
    });

    it('keeps the page out of search results, like its robots tag', async () => {
      const response = await proxy(requestTo(`/card/${LIVE_CARD}`));

      expect(response.headers.get('x-robots-tag')).toBe('noindex, nofollow');
    });

    it('answers an unknown card with a true 404', async () => {
      open = true;

      const response = await proxy(requestTo('/card/aaaaaaaaaaaaaaaaaaaaaa'));

      expect(response.headers.get('x-middleware-rewrite')).toBe('http://localhost:3000/404');
      expect(response.status).toBe(404);
    });

    it('answers a malformed id with a true 404 without reading the database', async () => {
      const response = await proxy(requestTo('/card/not-an-id'));

      expect(response.headers.get('x-middleware-rewrite')).toBe('http://localhost:3000/404');
      expect(response.status).toBe(404);
      expect(seasonCardExists).not.toHaveBeenCalled();
    });

    it("lets the page answer when the card's read does not finish in time", async () => {
      seasonCardExists.mockResolvedValue(null);

      const response = await proxy(requestTo('/card/aaaaaaaaaaaaaaaaaaaaaa'));

      expect(response.headers.get('x-middleware-next')).toBe('1');
    });
  });
});
