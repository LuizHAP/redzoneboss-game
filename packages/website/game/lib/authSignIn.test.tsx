import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { AuthProvider, useAuth } from './auth';

const signInWithPassword = vi.fn();

vi.mock('./supabase', () => ({
  isSupabaseConfigured: () => true,
  getSupabaseClient: () => ({
    auth: {
      getSession: () => Promise.resolve({ data: { session: null }, error: null }),
      onAuthStateChange: () => ({ data: { subscription: { unsubscribe: () => {} } } }),
      signInWithPassword,
    },
  }),
}));

vi.mock('./env', () => ({
  env: { mode: 'test', isDev: false, isProd: false, e2eAuth: false },
}));

function SignInProbe({ captchaToken }: { captchaToken?: string }) {
  const { signIn } = useAuth();
  return (
    <button type="button" onClick={() => void signIn('coach@example.com', 'secret1', captchaToken)}>
      Sign in
    </button>
  );
}

beforeEach(() => {
  signInWithPassword.mockReset().mockResolvedValue({ data: {}, error: null });
});

describe('AuthProvider sign-in', () => {
  it('sends the email and the password as before when there is no CAPTCHA token', async () => {
    render(
      <AuthProvider>
        <SignInProbe />
      </AuthProvider>
    );

    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }));

    await waitFor(() =>
      expect(signInWithPassword).toHaveBeenCalledWith({
        email: 'coach@example.com',
        password: 'secret1',
      })
    );
  });

  it("sends the CAPTCHA's token with the request when the form has one", async () => {
    render(
      <AuthProvider>
        <SignInProbe captchaToken="token-1" />
      </AuthProvider>
    );

    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }));

    await waitFor(() =>
      expect(signInWithPassword).toHaveBeenCalledWith({
        email: 'coach@example.com',
        password: 'secret1',
        options: { captchaToken: 'token-1' },
      })
    );
  });
});
