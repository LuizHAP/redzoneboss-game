import { describe, expect, it, vi } from 'vitest';

import { completeOAuthSignIn } from './completeOAuthSignIn';

import { serverEventsForTest } from '@game/server/testing/testAnalytics';

const exchanged = () =>
  vi.fn().mockResolvedValue({ data: { user: { id: 'auth-user-1' } }, error: null });

function back(query: Record<string, string>): URLSearchParams {
  return new URLSearchParams(query);
}

describe('completing a provider sign-in', () => {
  it('turns the code into the session and opens the game entry', async () => {
    const exchange = exchanged();

    const target = await completeOAuthSignIn(back({ provider: 'google', code: 'abc' }), exchange);

    expect(exchange).toHaveBeenCalledWith('abc');
    expect(target).toBe('/play');
    expect(serverEventsForTest()).toEqual([
      {
        person: { authUserId: 'auth-user-1' },
        event: 'game_login',
        properties: { method: 'google' },
      },
    ]);
  });

  it('keeps the game page the player started from', async () => {
    const target = await completeOAuthSignIn(
      back({ provider: 'discord', code: 'abc', returnUrl: '/play/roster' }),
      exchanged()
    );

    expect(target).toBe('/play?returnUrl=%2Fplay%2Froster');
  });

  it('drops a return address outside the game', async () => {
    const target = await completeOAuthSignIn(
      back({ provider: 'google', code: 'abc', returnUrl: 'https://evil.test/' }),
      exchanged()
    );

    expect(target).toBe('/play');
  });

  it('says the email has no invite when the database refused the account', async () => {
    const exchange = exchanged();

    const target = await completeOAuthSignIn(
      back({
        provider: 'google',
        error: 'server_error',
        error_code: 'unexpected_failure',
        error_description: 'Database error saving new user',
        returnUrl: '/play/roster',
      }),
      exchange
    );

    expect(target).toBe('/play/login?oauthError=no_invite&returnUrl=%2Fplay%2Froster');
    expect(exchange).not.toHaveBeenCalled();
    expect(serverEventsForTest()).toEqual([]);
  });

  it("points Apple users at Hide My Email when Apple's address has no invite", async () => {
    const target = await completeOAuthSignIn(
      back({
        provider: 'apple',
        error: 'server_error',
        error_description: 'Database error saving new user',
      }),
      exchanged()
    );

    expect(target).toBe('/play/login?oauthError=no_invite_apple');
  });

  it('says the sign-in was cancelled when the player turned the provider down', async () => {
    const target = await completeOAuthSignIn(
      back({ provider: 'google', error: 'access_denied' }),
      exchanged()
    );

    expect(target).toBe('/play/login?oauthError=cancelled');
  });

  it.each([
    ['another error', { provider: 'google', error: 'server_error', error_description: 'boom' }],
    ['no code', { provider: 'google' }],
    ['an unknown provider', { provider: 'github', code: 'abc' }],
  ])('reports a failed sign-in for %s', async (_case, query) => {
    expect(await completeOAuthSignIn(back(query), exchanged())).toBe(
      '/play/login?oauthError=failed'
    );
  });

  it('reports a failed sign-in when the code cannot become a session', async () => {
    const exchange = vi.fn().mockResolvedValue({ error: new Error('invalid flow state') });

    expect(await completeOAuthSignIn(back({ provider: 'google', code: 'old' }), exchange)).toBe(
      '/play/login?oauthError=failed'
    );
    expect(serverEventsForTest()).toEqual([]);
  });
});
