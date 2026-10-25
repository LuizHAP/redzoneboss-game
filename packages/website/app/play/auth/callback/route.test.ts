import { NextRequest } from 'next/server';
import { describe, expect, it, vi } from 'vitest';

import { GET } from './route';

const exchangeCodeForSession = vi.fn().mockResolvedValue({ data: {}, error: null });

vi.mock('@/lib/supabase/server', () => ({
  createClient: () => Promise.resolve({ auth: { exchangeCodeForSession } }),
}));

describe('GET /play/auth/callback', () => {
  it("turns the provider's code into the cookie session and redirects to the game", async () => {
    const response = await GET(
      new NextRequest('http://localhost:3000/play/auth/callback?provider=google&code=abc')
    );

    expect(exchangeCodeForSession).toHaveBeenCalledWith('abc');
    expect(response.status).toBe(307);
    expect(response.headers.get('location')).toBe('http://localhost:3000/play');
  });
});
