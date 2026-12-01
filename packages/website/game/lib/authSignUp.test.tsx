import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi, beforeEach } from 'vitest';

import { AuthProvider, useAuth } from './auth';

const signUp = vi.fn();

vi.mock('./supabase', () => ({
  isSupabaseConfigured: () => true,
  getSupabaseClient: () => ({
    auth: {
      getSession: () => Promise.resolve({ data: { session: null }, error: null }),
      onAuthStateChange: () => ({ data: { subscription: { unsubscribe: () => {} } } }),
      signUp,
    },
  }),
}));

vi.mock('./env', () => ({
  env: {
    mode: 'test',
    isDev: false,
    isProd: false,
    e2eAuth: false,
  },
}));

function SignUpProbe({ returnUrl, captchaToken }: { returnUrl?: string; captchaToken?: string }) {
  const { signUp: signUpWithAuth } = useAuth();
  return (
    <button
      type="button"
      onClick={() => void signUpWithAuth('player@example.com', 'secret1', returnUrl, captchaToken)}
    >
      Sign up
    </button>
  );
}

describe('AuthProvider sign-up', () => {
  beforeEach(() => {
    signUp.mockReset();
    signUp.mockResolvedValue({ data: {}, error: null });
  });

  it('sends the confirmation link to the route that signs the player in', async () => {
    render(
      <AuthProvider>
        <SignUpProbe />
      </AuthProvider>
    );

    await userEvent.click(screen.getByRole('button', { name: 'Sign up' }));

    await waitFor(() =>
      expect(signUp).toHaveBeenCalledWith({
        email: 'player@example.com',
        password: 'secret1',
        options: { emailRedirectTo: `${window.location.origin}/play/auth/confirm` },
      })
    );
  });

  it("sends the CAPTCHA's token only when the form has one", async () => {
    render(
      <AuthProvider>
        <SignUpProbe captchaToken="token-1" />
      </AuthProvider>
    );

    await userEvent.click(screen.getByRole('button', { name: 'Sign up' }));

    await waitFor(() =>
      expect(signUp).toHaveBeenCalledWith({
        email: 'player@example.com',
        password: 'secret1',
        options: {
          emailRedirectTo: `${window.location.origin}/play/auth/confirm`,
          captchaToken: 'token-1',
        },
      })
    );
  });

  it('sends the confirmation link through the confirm route with the return address', async () => {
    render(
      <AuthProvider>
        <SignUpProbe returnUrl="/play/groups/join?code=K7M4QX9P" />
      </AuthProvider>
    );

    await userEvent.click(screen.getByRole('button', { name: 'Sign up' }));

    await waitFor(() => expect(signUp).toHaveBeenCalled());
    expect(signUp.mock.calls[0]![0].options.emailRedirectTo).toBe(
      `${window.location.origin}/play/auth/confirm?returnUrl=%2Fplay%2Fgroups%2Fjoin%3Fcode%3DK7M4QX9P`
    );
  });

  it('sends no captchaToken key at all without a token', async () => {
    render(
      <AuthProvider>
        <SignUpProbe />
      </AuthProvider>
    );

    await userEvent.click(screen.getByRole('button', { name: 'Sign up' }));

    await waitFor(() => expect(signUp).toHaveBeenCalled());
    expect(Object.keys(signUp.mock.calls[0]![0].options)).toEqual(['emailRedirectTo']);
  });
});
