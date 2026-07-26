import { render, screen, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';

import { AuthProvider, useAuth } from './auth';

/**
 * Tests for AuthProvider session initialization.
 *
 * The regression guard here is 'stops loading when getSession() rejects': the
 * `supabase.auth.getSession().then(...)` chain had no `.catch()`, so a rejection
 * (network failure on cold start) left `isLoading` pinned at true and the app hung on
 * its loading screen forever. The remaining tests are characterization — they pass
 * both before and after the fix.
 */

const getSession = vi.fn();
const onAuthStateChange = vi.fn();
const isConfigured = vi.fn();

vi.mock('./supabase', () => ({
  isSupabaseConfigured: () => isConfigured(),
  getSupabaseClient: () => ({
    auth: {
      getSession,
      onAuthStateChange,
    },
  }),
}));

vi.mock('./env', () => ({
  env: {
    apiUrl: 'http://localhost:3001/api',
    mode: 'test',
    isDev: false,
    isProd: false,
    baseUrl: '/',
    e2eAuth: false,
  },
}));

function Probe() {
  const { isLoading, user, error, isConfigured: configured } = useAuth();
  return (
    <div>
      <span data-testid="loading">{String(isLoading)}</span>
      <span data-testid="configured">{String(configured)}</span>
      <span data-testid="user">{user?.id ?? 'none'}</span>
      <span data-testid="error">{error?.message ?? 'none'}</span>
    </div>
  );
}

function renderAuth() {
  return render(
    <AuthProvider>
      <Probe />
    </AuthProvider>
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  isConfigured.mockReturnValue(true);
  onAuthStateChange.mockReturnValue({ data: { subscription: { unsubscribe: vi.fn() } } });
  getSession.mockResolvedValue({ data: { session: null }, error: null });
});

describe('AuthProvider session initialization', () => {
  it('stops loading when getSession() rejects', async () => {
    getSession.mockRejectedValue(new Error('network down'));

    renderAuth();

    // Regression guard: without the .catch() this stayed 'true' forever.
    await waitFor(() => {
      expect(screen.getByTestId('loading')).toHaveTextContent('false');
    });
  });

  it('clears loading and leaves no user for an anonymous session', async () => {
    getSession.mockResolvedValue({ data: { session: null }, error: null });

    renderAuth();

    await waitFor(() => {
      expect(screen.getByTestId('loading')).toHaveTextContent('false');
    });
    expect(screen.getByTestId('user')).toHaveTextContent('none');
    expect(screen.getByTestId('error')).toHaveTextContent('none');
  });

  it('surfaces a getSession error object without hanging', async () => {
    getSession.mockResolvedValue({
      data: { session: null },
      error: { message: 'invalid refresh token' },
    });

    renderAuth();

    await waitFor(() => {
      expect(screen.getByTestId('error')).toHaveTextContent('invalid refresh token');
    });
    expect(screen.getByTestId('loading')).toHaveTextContent('false');
  });

  it('short-circuits to not-loading when Supabase is not configured', async () => {
    isConfigured.mockReturnValue(false);

    renderAuth();

    await waitFor(() => {
      expect(screen.getByTestId('loading')).toHaveTextContent('false');
    });
    expect(screen.getByTestId('configured')).toHaveTextContent('false');
    // Nothing should have been asked of Supabase at all.
    expect(getSession).not.toHaveBeenCalled();
  });

  it('subscribes to auth state changes when configured', async () => {
    renderAuth();

    await waitFor(() => {
      expect(onAuthStateChange).toHaveBeenCalledTimes(1);
    });
  });
});
