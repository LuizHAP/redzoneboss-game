import { render, screen } from '@testing-library/react';
import type { JSX } from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';

import { Route } from './signup';

/**
 * Characterization tests for the signup route's already-authenticated redirect.
 *
 * Added alongside putting `void` in front of `navigate({ to: '/' })`. The redirect
 * target and the "render nothing" behavior must be unchanged, so every assertion here
 * holds identically before and after.
 */

const mockNavigate = vi.fn();
vi.mock('@tanstack/react-router', () => ({
  createFileRoute: () => (options: unknown) => ({ options }),
  useNavigate: () => mockNavigate,
  Link: ({ children, to }: { children: React.ReactNode; to: string }) => (
    <a href={to}>{children}</a>
  ),
}));

const auth = {
  signUp: vi.fn(),
  isLoading: false,
  error: null as { message: string } | null,
  clearError: vi.fn(),
  isConfigured: true,
  user: null as { id: string } | null,
};

vi.mock('@/lib/auth', () => ({
  useAuth: () => auth,
}));

const SignupPage = (Route as unknown as { options: { component: () => JSX.Element | null } })
  .options.component;

beforeEach(() => {
  vi.clearAllMocks();
  auth.user = null;
  auth.error = null;
  auth.isLoading = false;
  auth.isConfigured = true;
});

describe('already authenticated', () => {
  it('redirects to the root route', () => {
    auth.user = { id: 'user-1' };

    render(<SignupPage />);

    expect(mockNavigate).toHaveBeenCalledWith({ to: '/' });
  });

  it('renders nothing while redirecting', () => {
    auth.user = { id: 'user-1' };

    const { container } = render(<SignupPage />);

    expect(container).toBeEmptyDOMElement();
  });
});

describe('anonymous visitor', () => {
  it('shows the signup form without redirecting', () => {
    render(<SignupPage />);

    expect(mockNavigate).not.toHaveBeenCalled();
    expect(screen.getByLabelText(/^Email/i)).toBeInTheDocument();
  });

  it('renders the password and confirmation fields', () => {
    render(<SignupPage />);

    expect(screen.getByLabelText(/^Password/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Confirm Password/i)).toBeInTheDocument();
  });
});
