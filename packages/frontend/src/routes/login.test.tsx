import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { JSX } from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';

import { Route } from './login';

/**
 * Characterization tests for the login route's redirect handling.
 *
 * Added alongside putting `void` in front of both `navigate({ to: getRedirectUrl() })`
 * calls. The redirect target — including the open-redirect guard that rejects anything
 * not starting with '/' — must be unchanged, so every assertion here holds identically
 * before and after.
 */

let search: { returnUrl?: string } = {};

const mockNavigate = vi.fn();
vi.mock('@tanstack/react-router', () => ({
  createFileRoute: () => (options: unknown) => ({ options, useSearch: () => search }),
  useNavigate: () => mockNavigate,
  Link: ({ children, to }: { children: React.ReactNode; to: string }) => (
    <a href={to}>{children}</a>
  ),
}));

const auth = {
  signIn: vi.fn(),
  isLoading: false,
  error: null as { message: string } | null,
  clearError: vi.fn(),
  isConfigured: true,
  user: null as { id: string } | null,
};

vi.mock('@/lib/auth', () => ({
  useAuth: () => auth,
}));

const LoginPage = (Route as unknown as { options: { component: () => JSX.Element | null } }).options
  .component;

beforeEach(() => {
  vi.clearAllMocks();
  search = {};
  auth.user = null;
  auth.error = null;
  auth.isLoading = false;
  auth.isConfigured = true;
  auth.signIn.mockResolvedValue({ error: null });
});

describe('redirect when already authenticated', () => {
  it('goes to the root route by default', () => {
    auth.user = { id: 'user-1' };

    render(<LoginPage />);

    expect(mockNavigate).toHaveBeenCalledWith({ to: '/' });
  });

  it('honors an internal returnUrl', () => {
    auth.user = { id: 'user-1' };
    search = { returnUrl: '/roster' };

    render(<LoginPage />);

    expect(mockNavigate).toHaveBeenCalledWith({ to: '/roster' });
  });

  it('refuses an external returnUrl and falls back to the root', () => {
    auth.user = { id: 'user-1' };
    search = { returnUrl: 'https://evil.example.com' };

    render(<LoginPage />);

    // Open-redirect guard: only paths starting with '/' are accepted.
    expect(mockNavigate).toHaveBeenCalledWith({ to: '/' });
  });

  it('renders nothing while redirecting', () => {
    auth.user = { id: 'user-1' };

    const { container } = render(<LoginPage />);

    expect(container).toBeEmptyDOMElement();
  });
});

describe('successful sign-in', () => {
  it('redirects to the resolved url after signIn succeeds', async () => {
    search = { returnUrl: '/standings' };
    const user = userEvent.setup();
    render(<LoginPage />);

    await user.type(screen.getByLabelText(/^Email/i), 'coach@example.com');
    await user.type(screen.getByLabelText(/^Password/i), 'secret123');
    await user.click(screen.getByRole('button', { name: /Sign In/i }));

    await waitFor(() => {
      expect(auth.signIn).toHaveBeenCalledWith('coach@example.com', 'secret123');
    });
    await waitFor(() => {
      expect(mockNavigate).toHaveBeenCalledWith({ to: '/standings' });
    });
  });

  it('does not redirect when signIn returns an error', async () => {
    auth.signIn.mockResolvedValue({ error: { message: 'Invalid credentials' } });
    const user = userEvent.setup();
    render(<LoginPage />);

    await user.type(screen.getByLabelText(/^Email/i), 'coach@example.com');
    await user.type(screen.getByLabelText(/^Password/i), 'wrong');
    await user.click(screen.getByRole('button', { name: /Sign In/i }));

    await waitFor(() => {
      expect(auth.signIn).toHaveBeenCalled();
    });
    expect(mockNavigate).not.toHaveBeenCalled();
  });
});
