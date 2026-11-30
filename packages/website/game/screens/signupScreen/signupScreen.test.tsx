import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi, beforeEach } from 'vitest';

import { SignupScreen } from './signupScreen';

import { resetNavigation, router, setSearchParams } from '@game/__tests__/mocks/nextNavigation';

/**
 * Characterization tests for the signup route's already-authenticated redirect.
 *
 * Added alongside putting `void` in front of `navigate({ to: '/' })`. The redirect
 * target and the "render nothing" behavior must be unchanged, so every assertion here
 * holds identically before and after.
 */

vi.mock('next/navigation', () => import('@game/__tests__/mocks/nextNavigation'));

const loadPage = vi.fn();
vi.mock('@game/navigation/loadPage', () => ({ loadPage: (url: string) => loadPage(url) }));

const oauthButtons = vi.fn();
vi.mock('@game/components/auth/oauthButtons/oauthButtons', () => ({
  OAuthButtons: (props: unknown) => {
    oauthButtons(props);
    return null;
  },
}));

const auth = {
  signUp: vi.fn(),
  isLoading: false,
  error: null as { message: string } | null,
  clearError: vi.fn(),
  isConfigured: true,
  user: null as { id: string } | null,
};

vi.mock('@game/lib/auth', () => ({
  useAuth: () => auth,
}));

beforeEach(() => {
  vi.clearAllMocks();
  resetNavigation();
  auth.user = null;
  auth.error = null;
  auth.isLoading = false;
  auth.isConfigured = true;
});

describe('already authenticated', () => {
  it('redirects to the game entry', () => {
    auth.user = { id: 'user-1' };

    render(<SignupScreen />);

    expect(loadPage).toHaveBeenCalledWith('/play');
  });

  it('renders nothing while redirecting', () => {
    auth.user = { id: 'user-1' };

    const { container } = render(<SignupScreen />);

    expect(container).toBeEmptyDOMElement();
  });

  it('goes to the game entry when the sign-up signs the player in', () => {
    const { rerender, container } = render(<SignupScreen />);

    auth.user = { id: 'user-1' };
    rerender(<SignupScreen />);

    expect(loadPage).toHaveBeenCalledWith('/play');
    expect(container).toBeEmptyDOMElement();
  });
});

describe('anonymous visitor', () => {
  it('shows the signup form without redirecting', () => {
    render(<SignupScreen />);

    expect(loadPage).not.toHaveBeenCalled();
    expect(router.replace).not.toHaveBeenCalled();
    expect(screen.getByLabelText(/^Email/i)).toBeInTheDocument();
  });

  // The database refuses an email off the invite list, and Supabase Auth says only this.
  it('tells an email with no invite why it cannot sign up', () => {
    auth.error = { message: 'Database error saving new user' };

    render(<SignupScreen />);

    expect(screen.getByRole('alert')).toHaveTextContent(
      'This email has no invite to Redzone Boss yet'
    );
  });

  it('renders the password and confirmation fields', () => {
    render(<SignupScreen />);

    expect(screen.getByLabelText(/^Password/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Confirm Password/i)).toBeInTheDocument();
  });
});

describe('a visitor sent here with a return address', () => {
  const JOIN = '/play/groups/join?code=K7M4QX9P';

  async function fillAndSubmit() {
    const user = userEvent.setup();
    await user.type(screen.getByLabelText(/^Email/i), 'coach@example.com');
    await user.type(screen.getByLabelText(/^Password/i), 'secret123');
    await user.type(screen.getByLabelText(/Confirm Password/i), 'secret123');
    await user.click(screen.getByRole('button', { name: /Create Account/i }));
  }

  it('carries a return address under /play to the providers, the sign-in link and the sign-up', async () => {
    setSearchParams(`returnUrl=${encodeURIComponent(JOIN)}`);
    auth.signUp.mockResolvedValue({ error: null });

    render(<SignupScreen providers={['google']} />);
    await fillAndSubmit();

    expect(oauthButtons).toHaveBeenCalledWith(expect.objectContaining({ returnUrl: JOIN }));
    expect(screen.getByRole('link', { name: 'Sign in' })).toHaveAttribute(
      'href',
      `/play/login?returnUrl=${encodeURIComponent(JOIN)}`
    );
    await waitFor(() =>
      expect(auth.signUp).toHaveBeenCalledWith('coach@example.com', 'secret123', JOIN)
    );
  });

  it('drops a return address outside /play', async () => {
    setSearchParams('returnUrl=https://evil.example.com');
    auth.signUp.mockResolvedValue({ error: null });

    render(<SignupScreen providers={['google']} />);
    await fillAndSubmit();

    expect(oauthButtons).toHaveBeenCalledWith(expect.objectContaining({ returnUrl: null }));
    expect(screen.getByRole('link', { name: 'Sign in' })).toHaveAttribute('href', '/play/login');
    await waitFor(() =>
      expect(auth.signUp).toHaveBeenCalledWith('coach@example.com', 'secret123', undefined)
    );
  });

  it('goes to the return address when the sign-up signs the player in', () => {
    setSearchParams(`returnUrl=${encodeURIComponent(JOIN)}`);
    const { rerender } = render(<SignupScreen />);

    auth.user = { id: 'user-1' };
    rerender(<SignupScreen />);

    expect(loadPage).toHaveBeenCalledWith(JOIN);
  });
});
