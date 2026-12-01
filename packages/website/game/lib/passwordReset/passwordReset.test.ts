import { beforeEach, describe, expect, it, vi } from 'vitest';

import { requestPasswordReset, setNewPassword } from './passwordReset';

const resetPasswordForEmail = vi.fn();
const updateUser = vi.fn();

vi.mock('@game/lib/supabase', () => ({
  getSupabaseClient: () => ({ auth: { resetPasswordForEmail, updateUser } }),
}));

beforeEach(() => {
  resetPasswordForEmail.mockReset().mockResolvedValue({ data: {}, error: null });
  updateUser.mockReset().mockResolvedValue({ data: {}, error: null });
});

describe('the password reset', () => {
  it("asks for a link that opens the game's reset screen", async () => {
    await requestPasswordReset(' coach@example.test ');

    expect(resetPasswordForEmail).toHaveBeenCalledWith('coach@example.test', {
      redirectTo: `${window.location.origin}/play/reset-password`,
    });
  });

  it("sends the CAPTCHA's token only when the form has one", async () => {
    await requestPasswordReset('coach@example.test', 'token-1');

    expect(resetPasswordForEmail).toHaveBeenCalledWith('coach@example.test', {
      redirectTo: `${window.location.origin}/play/reset-password`,
      captchaToken: 'token-1',
    });
    expect(Object.keys(resetPasswordForEmail.mock.calls[0]![1])).toEqual([
      'redirectTo',
      'captchaToken',
    ]);
  });

  it('sends no captchaToken key without a token', async () => {
    await requestPasswordReset('coach@example.test');

    expect(Object.keys(resetPasswordForEmail.mock.calls[0]![1])).toEqual(['redirectTo']);
  });

  it('reports a request that failed outright, such as too many in a row', async () => {
    const error = { code: 'over_email_send_rate_limit', message: 'Rate limit' };
    resetPasswordForEmail.mockResolvedValue({ data: null, error });

    expect(await requestPasswordReset('coach@example.test')).toEqual({ error });
  });

  it('saves the new password on the signed-in account', async () => {
    expect(await setNewPassword('secret12')).toEqual({ error: null });
    expect(updateUser).toHaveBeenCalledWith({ password: 'secret12' });
  });
});
