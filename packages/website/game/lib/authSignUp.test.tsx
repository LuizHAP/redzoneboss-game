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
    apiUrl: 'http://localhost:3001/api',
    mode: 'test',
    isDev: false,
    isProd: false,
    e2eAuth: false,
  },
}));

function SignUpProbe() {
  const { signUp: signUpWithAuth } = useAuth();
  return (
    <button type="button" onClick={() => void signUpWithAuth('player@example.com', 'secret1')}>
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
        options: { emailRedirectTo: `${window.location.origin}/jogar` },
      })
    );
  });
});
