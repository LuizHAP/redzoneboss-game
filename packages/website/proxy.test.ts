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
    expect(config.matcher).toEqual(['/jogar', '/jogar/:path*']);
  });

  it.each(['/jogar', '/jogar/login', '/jogar/game/abc'])(
    'answers %s with the not-found page while the game is closed',
    async (path) => {
      const response = await proxy(requestTo(path));

      expect(response.headers.get('x-middleware-rewrite')).toBe('http://localhost:3000/404');
      expect(response.status).toBe(404);
    }
  );

  it('lets the request through while the game is open', async () => {
    open = true;

    const response = await proxy(requestTo('/jogar/roster'));

    expect(response.headers.get('x-middleware-next')).toBe('1');
    expect(response.headers.get('x-middleware-rewrite')).toBeNull();
  });
});
