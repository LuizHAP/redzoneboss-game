import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi, beforeEach } from 'vitest';

import { LoginScreen } from './loginScreen';

import { resetNavigation, router, setSearchParams } from '@game/__tests__/mocks/nextNavigation';

/**
 * Characterization tests for the login route's redirect handling.
 *
 * Added alongside putting `void` in front of both `navigate({ to: getRedirectUrl() })`
 * calls. The redirect target — including the open-redirect guard that rejects anything
 * not starting with '/' — must be unchanged, so every assertion here holds identically
 * before and after.
 */

vi.mock('next/navigation', () => import('@game/__tests__/mocks/nextNavigation'));

const loadPage = vi.fn();
vi.mock('@game/navigation/loadPage', () => ({ loadPage: (url: string) => loadPage(url) }));

const auth = {
  signIn: vi.fn(),
  isLoading: false,
  error: null as { message: string } | null,
  clearError: vi.fn(),
  isConfigured: true,
  user: null as { id: string } | null,
};

vi.mock('@game/lib/auth', () => ({
  useAuth: () => auth,
}));

const trackGameEvent = vi.fn();
vi.mock('@game/lib/analytics/gameAnalytics', () => ({
  trackGameEvent: (...args: unknown[]) => trackGameEvent(...args),
}));

beforeEach(() => {
  vi.clearAllMocks();
  resetNavigation();
  auth.user = null;
  auth.error = null;
  auth.isLoading = false;
  auth.isConfigured = true;
  auth.signIn.mockResolvedValue({ error: null });
});

describe('redirect when already authenticated', () => {
  it('goes to the game entry by default', () => {
    auth.user = { id: 'user-1' };

    render(<LoginScreen />);

    expect(loadPage).toHaveBeenCalledWith('/play');
  });

  it('honors an internal returnUrl', () => {
    auth.user = { id: 'user-1' };
    setSearchParams('returnUrl=/play/roster');

    render(<LoginScreen />);

    expect(loadPage).toHaveBeenCalledWith('/play/roster');
  });

  it('refuses an external returnUrl and falls back to the game entry', () => {
    auth.user = { id: 'user-1' };
    setSearchParams('returnUrl=https://evil.example.com');

    render(<LoginScreen />);

    expect(loadPage).toHaveBeenCalledWith('/play');
  });

  it('renders nothing while redirecting', () => {
    auth.user = { id: 'user-1' };

    const { container } = render(<LoginScreen />);

    expect(container).toBeEmptyDOMElement();
  });

  it('redirects when the session arrives while the form is open', () => {
    setSearchParams('returnUrl=/play/roster');
    const { rerender, container } = render(<LoginScreen />);

    auth.user = { id: 'user-1' };
    rerender(<LoginScreen />);

    expect(loadPage).toHaveBeenCalledWith('/play/roster');
    expect(container).toBeEmptyDOMElement();
  });
});

describe('successful sign-in', () => {
  it('redirects to the resolved url after signIn succeeds', async () => {
    setSearchParams('returnUrl=/play/standings');
    const user = userEvent.setup();
    render(<LoginScreen />);

    await user.type(screen.getByLabelText(/^Email/i), 'coach@example.com');
    await user.type(screen.getByLabelText(/^Password/i), 'secret123');
    await user.click(screen.getByRole('button', { name: /Sign In/i }));

    await waitFor(() => {
      expect(auth.signIn).toHaveBeenCalledWith('coach@example.com', 'secret123');
    });
    await waitFor(() => {
      expect(loadPage).toHaveBeenCalledWith('/play/standings');
    });
    expect(trackGameEvent).toHaveBeenCalledWith('game_login');
  });

  it('does not redirect when signIn returns an error', async () => {
    auth.signIn.mockResolvedValue({ error: { message: 'Invalid credentials' } });
    const user = userEvent.setup();
    render(<LoginScreen />);

    await user.type(screen.getByLabelText(/^Email/i), 'coach@example.com');
    await user.type(screen.getByLabelText(/^Password/i), 'wrong');
    await user.click(screen.getByRole('button', { name: /Sign In/i }));

    await waitFor(() => {
      expect(auth.signIn).toHaveBeenCalled();
    });
    expect(trackGameEvent).not.toHaveBeenCalled();
    expect(loadPage).not.toHaveBeenCalled();
    expect(router.replace).not.toHaveBeenCalled();
  });
});

describe('a player who forgot the password', () => {
  it('finds the way to a new one under the password field', () => {
    render(<LoginScreen />);

    expect(screen.getByRole('link', { name: 'Forgot password?' })).toHaveAttribute(
      'href',
      '/play/forgot-password'
    );
  });
});
