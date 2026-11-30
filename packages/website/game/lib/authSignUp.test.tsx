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

function SignUpProbe({ returnUrl }: { returnUrl?: string }) {
  const { signUp: signUpWithAuth } = useAuth();
  return (
    <button
      type="button"
      onClick={() => void signUpWithAuth('player@example.com', 'secret1', returnUrl)}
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

  it('sends the confirmation link back to the game', async () => {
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
        options: { emailRedirectTo: `${window.location.origin}/play` },
      })
    );
  });

  it('sends the confirmation link to the game entry with the return address', async () => {
    render(
      <AuthProvider>
        <SignUpProbe returnUrl="/play/groups/join?code=K7M4QX9P" />
      </AuthProvider>
    );

    await userEvent.click(screen.getByRole('button', { name: 'Sign up' }));

    await waitFor(() =>
      expect(signUp).toHaveBeenCalledWith({
        email: 'player@example.com',
        password: 'secret1',
        options: {
          emailRedirectTo: `${window.location.origin}/play?returnUrl=%2Fplay%2Fgroups%2Fjoin%3Fcode%3DK7M4QX9P`,
        },
      })
    );
  });
});
