import { describe, expect, it, vi } from 'vitest';

import { completeEmailConfirmation } from './completeEmailConfirmation';

import { serverEventsForTest } from '@game/server/testing/testAnalytics';

function landing(query: string, exchange = vi.fn().mockResolvedValue({ error: null })) {
  return completeEmailConfirmation(new URLSearchParams(query), exchange);
}

describe('completeEmailConfirmation', () => {
  it('enters the game once the code became the session, and records the sign-in', async () => {
    const exchange = vi
      .fn()
      .mockResolvedValue({ data: { user: { id: 'auth-user-1' } }, error: null });

    expect(await landing('code=abc', exchange)).toBe('/play');
    expect(exchange).toHaveBeenCalledWith('abc');
    expect(serverEventsForTest()).toEqual([
      {
        person: { authUserId: 'auth-user-1' },
        event: 'game_login',
        properties: { method: 'email' },
      },
    ]);
  });

  it('goes to the return address under /play and drops any other', async () => {
    expect(await landing('code=abc&returnUrl=%2Fplay%2Fgroups%2Fjoin%3Fcode%3DK7M4QX9P')).toBe(
      '/play/groups/join?code=K7M4QX9P'
    );
    expect(await landing('code=abc&returnUrl=https%3A%2F%2Fevil.example.com')).toBe('/play');
  });

  it('says the email is confirmed when the code cannot sign in this browser', async () => {
    const exchange = vi.fn().mockResolvedValue({ error: { code: 'bad_code_verifier' } });

    expect(await landing('code=abc', exchange)).toBe('/play/login?emailConfirmed=1');
    expect(serverEventsForTest()).toEqual([]);
  });

  it('says the email is confirmed when the exchange throws', async () => {
    const exchange = vi.fn().mockRejectedValue(new Error('network'));

    expect(await landing('code=abc', exchange)).toBe('/play/login?emailConfirmed=1');
  });

  it("passes Supabase's link error to the sign-in screen without trying the code", async () => {
    const exchange = vi.fn();

    expect(await landing('error=access_denied&error_code=otp_expired', exchange)).toBe(
      '/play/login?linkError=otp_expired'
    );
    expect(exchange).not.toHaveBeenCalled();
  });

  it('calls an error without a code unknown', async () => {
    expect(await landing('error=server_error&error_description=Oops')).toBe(
      '/play/login?linkError=unknown'
    );
  });

  it('opens the sign-in screen when the address carries nothing', async () => {
    expect(await landing('')).toBe('/play/login');
  });

  it.each(['<script>', 'OTP_EXPIRED', 'a'.repeat(65), 'otp expired'])(
    'never passes a link error like %s through',
    async (code) => {
      const target = await landing(new URLSearchParams({ error_code: code }).toString());

      expect(target).toBe('/play/login?linkError=unknown');
    }
  );
});
