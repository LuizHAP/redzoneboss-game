import { render, screen } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';

import { SignupScreen } from './signupScreen';

import { resetNavigation, router } from '@game/__tests__/mocks/nextNavigation';

/**
 * Characterization tests for the signup route's already-authenticated redirect.
 *
 * Added alongside putting `void` in front of `navigate({ to: '/' })`. The redirect
 * target and the "render nothing" behavior must be unchanged, so every assertion here
 * holds identically before and after.
 */

vi.mock('next/navigation', () => import('@game/__tests__/mocks/nextNavigation'));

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

    expect(router.push).toHaveBeenCalledWith('/jogar');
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

    expect(router.push).toHaveBeenCalledWith('/jogar');
    expect(container).toBeEmptyDOMElement();
  });
});

describe('anonymous visitor', () => {
  it('shows the signup form without redirecting', () => {
    render(<SignupScreen />);

    expect(router.push).not.toHaveBeenCalled();
    expect(router.replace).not.toHaveBeenCalled();
    expect(screen.getByLabelText(/^Email/i)).toBeInTheDocument();
  });

  it('renders the password and confirmation fields', () => {
    render(<SignupScreen />);

    expect(screen.getByLabelText(/^Password/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Confirm Password/i)).toBeInTheDocument();
  });
});
