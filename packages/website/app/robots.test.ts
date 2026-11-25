import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import robots from './robots';

import { forgetGameAvailability } from '@/lib/gameAvailability';

const order: string[] = [];
const maybeSingle = vi.fn();

vi.mock('next/server', () => ({
  connection: () => {
    order.push('connection');
    return Promise.resolve();
  },
}));
vi.mock('@/lib/supabase/api', () => ({
  createApiClient: () => ({
    from: () => ({
      select: () => ({
        eq: () => ({
          abortSignal: () => ({
            maybeSingle: () => {
              order.push('flag');
              return maybeSingle();
            },
          }),
        }),
      }),
    }),
  }),
}));

const sitemap = 'https://redzoneboss.com/sitemap.xml';
const closed = {
  rules: { userAgent: '*', allow: '/', disallow: ['/play', '/api/'] },
  sitemap,
};
const open = {
  rules: { userAgent: '*', allow: '/', disallow: ['/api/'] },
  sitemap,
};

describe('robots.txt', () => {
  beforeEach(() => {
    forgetGameAvailability();
    maybeSingle.mockReset();
    order.length = 0;
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('lets crawlers into the game once the flag is on, still out of the API', async () => {
    maybeSingle.mockResolvedValue({ data: { enabled: true }, error: null });

    await expect(robots()).resolves.toEqual(open);
  });

  it('keeps crawlers out of the game and the API while the flag is off', async () => {
    maybeSingle.mockResolvedValue({ data: { enabled: false }, error: null });

    await expect(robots()).resolves.toEqual(closed);
  });

  it('answers closed when the flag row is missing', async () => {
    maybeSingle.mockResolvedValue({ data: null, error: null });

    await expect(robots()).resolves.toEqual(closed);
  });

  it('answers closed when the flag cannot be read and was never read before', async () => {
    maybeSingle.mockRejectedValue(new Error('network'));

    await expect(robots()).resolves.toEqual(closed);
  });

  it('shows a flip from off to on after the 15 second window', async () => {
    maybeSingle.mockResolvedValue({ data: { enabled: false }, error: null });
    await expect(robots()).resolves.toEqual(closed);

    maybeSingle.mockResolvedValue({ data: { enabled: true }, error: null });
    vi.advanceTimersByTime(15_001);

    await expect(robots()).resolves.toEqual(open);
  });

  it('waits for the request before reading the flag, so it is never prerendered', async () => {
    maybeSingle.mockResolvedValue({ data: { enabled: true }, error: null });

    await robots();

    expect(order).toEqual(['connection', 'flag']);
  });
});
