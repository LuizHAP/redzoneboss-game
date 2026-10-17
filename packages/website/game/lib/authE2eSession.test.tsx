import { act, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { AuthProvider, useAuth } from './auth';

vi.mock('./supabase', () => ({
  isSupabaseConfigured: () => false,
  getSupabaseClient: () => {
    throw new Error('Supabase is not used in E2E test-auth mode');
  },
}));

vi.mock('./env', () => ({
  env: {
    apiUrl: 'http://localhost:3001/api',
    mode: 'test',
    isDev: false,
    isProd: false,
    e2eAuth: true,
  },
}));

function Probe() {
  const { user, signIn, signOut } = useAuth();
  return (
    <div>
      <span data-testid="user">{user?.id ?? 'none'}</span>
      <button onClick={() => void signIn('e2e@test.local', 'any')}>in</button>
      <button onClick={() => void signOut()}>out</button>
    </div>
  );
}

describe('the E2E test-auth session', () => {
  it('tells the server it is signed in through a cookie, and forgets it on sign-out', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(() => Promise.resolve(new Response('{}')))
    );
    render(
      <AuthProvider>
        <Probe />
      </AuthProvider>
    );

    await act(async () => screen.getByText('in').click());
    await waitFor(() => expect(screen.getByTestId('user')).not.toHaveTextContent('none'));
    expect(document.cookie).toContain('e2e-auth-session=1');

    await act(async () => screen.getByText('out').click());
    await waitFor(() => expect(screen.getByTestId('user')).toHaveTextContent('none'));
    expect(document.cookie).not.toContain('e2e-auth-session');
    vi.unstubAllGlobals();
  });
});
