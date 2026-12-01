import { beforeEach, describe, expect, it, vi } from 'vitest';

import { signInWithProvider } from './signInWithProvider';

const signInWithOAuth = vi.fn();

vi.mock('@game/lib/supabase', () => ({
  getSupabaseClient: () => ({ auth: { signInWithOAuth } }),
}));

beforeEach(() => {
  signInWithOAuth.mockReset().mockResolvedValue({ data: {}, error: null });
});

describe('signing in with a provider', () => {
  it("comes back to the game's callback, naming the provider and the game page to return to", async () => {
    await signInWithProvider('google', '/play/roster');

    expect(signInWithOAuth).toHaveBeenCalledWith({
      provider: 'google',
      options: {
        redirectTo: `${window.location.origin}/play/auth/callback?provider=google&returnUrl=%2Fplay%2Froster`,
      },
    });
  });

  it('drops a return address outside the game', async () => {
    await signInWithProvider('discord', 'https://evil.test/play');

    expect(signInWithOAuth).toHaveBeenCalledWith({
      provider: 'discord',
      options: { redirectTo: `${window.location.origin}/play/auth/callback?provider=discord` },
    });
  });

  it('reports a provider Supabase refuses to start', async () => {
    const error = { code: 'provider_disabled', message: 'provider is not enabled' };
    signInWithOAuth.mockResolvedValue({ data: null, error });

    expect(await signInWithProvider('apple', null)).toEqual({ error });
  });
});
