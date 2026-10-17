import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { config, proxy } from './proxy';

let open = false;

vi.mock('@/lib/gameAvailability', () => ({
  isGameOpen: () => Promise.resolve(open),
}));

function requestTo(path: string) {
  return new NextRequest(new URL(path, 'http://localhost:3000'));
}

describe('proxy', () => {
  beforeEach(() => {
    open = false;
  });

  it('covers the game entry and every game address', () => {
    expect(config.matcher).toEqual(['/play', '/play/:path*']);
  });

  it.each(['/play', '/play/login', '/play/game/abc'])(
    'answers %s with the not-found page while the game is closed',
    async (path) => {
      const response = await proxy(requestTo(path));

      expect(response.headers.get('x-middleware-rewrite')).toBe('http://localhost:3000/404');
      expect(response.status).toBe(404);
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

  it('lets the request through while the game is open', async () => {
    open = true;

    const response = await proxy(requestTo('/play/roster'));

    expect(response.headers.get('x-middleware-next')).toBe('1');
    expect(response.headers.get('x-middleware-rewrite')).toBeNull();
  });
});
