import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { GET } from './route';

const exchangeCodeForSession = vi.fn();

vi.mock('@/lib/supabase/server', () => ({
  createClient: () => Promise.resolve({ auth: { exchangeCodeForSession } }),
}));

beforeEach(() => {
  exchangeCodeForSession.mockReset().mockResolvedValue({ data: {}, error: null });
});

describe('GET /play/auth/confirm', () => {
  it("turns the confirmation link's code into the cookie session and enters the game", async () => {
    const response = await GET(new NextRequest('http://localhost:3000/play/auth/confirm?code=abc'));

    expect(exchangeCodeForSession).toHaveBeenCalledWith('abc');
    expect(response.status).toBe(307);
    expect(response.headers.get('location')).toBe('http://localhost:3000/play');
  });

  it('sends a link opened in another browser to the sign-in screen, email confirmed', async () => {
    exchangeCodeForSession.mockResolvedValue({ data: {}, error: { code: 'bad_code_verifier' } });

    const response = await GET(new NextRequest('http://localhost:3000/play/auth/confirm?code=abc'));

    expect(response.status).toBe(307);
    expect(response.headers.get('location')).toBe(
      'http://localhost:3000/play/login?emailConfirmed=1'
    );
  });
});
