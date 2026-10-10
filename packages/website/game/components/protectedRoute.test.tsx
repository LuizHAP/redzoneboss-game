/**
 * ProtectedRoute Component Tests
 *
 * Unit tests for authentication protection logic.
 */

import { render, screen } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach, type Mock } from 'vitest';

import { ProtectedRoute, useRequireAuth } from './protectedRoute';

import {
  resetNavigation,
  router,
  setPathname,
  setSearchParams,
} from '@game/__tests__/mocks/nextNavigation';
import { useAuth } from '@game/lib/auth';

// Mock the auth hook
vi.mock('@game/lib/auth', () => ({
  useAuth: vi.fn(),
}));

vi.mock('next/navigation', () => import('@game/__tests__/mocks/nextNavigation'));

function redirectTarget(): URL {
  expect(router.replace).toHaveBeenCalledTimes(1);
  return new URL(router.replace.mock.calls[0]![0], 'http://game.test');
}

describe('ProtectedRoute Component', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    resetNavigation();
    setPathname('/jogar/protected');
    setSearchParams('test=1');
  });

  describe('when loading', () => {
    it('should show loading spinner while checking auth', () => {
      (useAuth as Mock).mockReturnValue({
        user: null,
        isLoading: true,
        isConfigured: true,
      });

      render(
        <ProtectedRoute>
          <div>Protected Content</div>
        </ProtectedRoute>
      );

      expect(screen.queryByText('Protected Content')).not.toBeInTheDocument();
    });

    it('should show custom fallback when provided', () => {
      (useAuth as Mock).mockReturnValue({
        user: null,
        isLoading: true,
        isConfigured: true,
      });

      render(
        <ProtectedRoute fallback={<div>Custom Loading...</div>}>
          <div>Protected Content</div>
        </ProtectedRoute>
      );

      expect(screen.getByText('Custom Loading...')).toBeInTheDocument();
    });
  });

  describe('when Supabase is not configured', () => {
    it('should allow access without authentication', () => {
      (useAuth as Mock).mockReturnValue({
        user: null,
        isLoading: false,
        isConfigured: false,
      });

      render(
        <ProtectedRoute>
          <div>Protected Content</div>
        </ProtectedRoute>
      );

      expect(screen.getByText('Protected Content')).toBeInTheDocument();
    });

    it('should log a warning about Supabase not being configured', () => {
      const consoleSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});

      (useAuth as Mock).mockReturnValue({
        user: null,
        isLoading: false,
        isConfigured: false,
      });

      render(
        <ProtectedRoute>
          <div>Protected Content</div>
        </ProtectedRoute>
      );

      expect(consoleSpy).toHaveBeenCalledWith(
        expect.stringContaining('Supabase is not configured')
      );

      consoleSpy.mockRestore();
    });
  });

  describe('when not authenticated', () => {
    it('should redirect to login page', () => {
      (useAuth as Mock).mockReturnValue({
        user: null,
        isLoading: false,
        isConfigured: true,
      });

      render(
        <ProtectedRoute>
          <div>Protected Content</div>
        </ProtectedRoute>
      );

      expect(redirectTarget().pathname).toBe('/jogar/login');
    });

    it('should redirect to custom URL when redirectTo is specified', () => {
      (useAuth as Mock).mockReturnValue({
        user: null,
        isLoading: false,
        isConfigured: true,
      });

      render(
        <ProtectedRoute redirectTo="/custom-login">
          <div>Protected Content</div>
        </ProtectedRoute>
      );

      expect(redirectTarget().pathname).toBe('/custom-login');
    });

    it('should include returnUrl in redirect search params', () => {
      (useAuth as Mock).mockReturnValue({
        user: null,
        isLoading: false,
        isConfigured: true,
      });

      render(
        <ProtectedRoute>
          <div>Protected Content</div>
        </ProtectedRoute>
      );

      expect(redirectTarget().searchParams.get('returnUrl')).toBe('/jogar/protected?test=1');
    });
  });

  describe('when authenticated', () => {
    it('should render children', () => {
      (useAuth as Mock).mockReturnValue({
        user: { id: '123', email: 'test@example.com' },
        isLoading: false,
        isConfigured: true,
      });

      render(
        <ProtectedRoute>
          <div>Protected Content</div>
        </ProtectedRoute>
      );

      expect(screen.getByText('Protected Content')).toBeInTheDocument();
    });

    it('should render nested children correctly', () => {
      (useAuth as Mock).mockReturnValue({
        user: { id: '123', email: 'test@example.com' },
        isLoading: false,
        isConfigured: true,
      });

      render(
        <ProtectedRoute>
          <div>
            <h1>Dashboard</h1>
            <p>Welcome to your dashboard</p>
          </div>
        </ProtectedRoute>
      );

      expect(screen.getByText('Dashboard')).toBeInTheDocument();
      expect(screen.getByText('Welcome to your dashboard')).toBeInTheDocument();
    });
  });
});

describe('useRequireAuth Hook', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should return authenticated true when user exists', () => {
    (useAuth as Mock).mockReturnValue({
      user: { id: '123', email: 'test@example.com' },
      isLoading: false,
      isConfigured: true,
    });

    const TestComponent = () => {
      const { isAuthenticated, isLoading } = useRequireAuth();
      return (
        <div>
          <span data-testid="authenticated">{String(isAuthenticated)}</span>
          <span data-testid="loading">{String(isLoading)}</span>
        </div>
      );
    };

    render(<TestComponent />);

    expect(screen.getByTestId('authenticated')).toHaveTextContent('true');
    expect(screen.getByTestId('loading')).toHaveTextContent('false');
  });

  it('should return authenticated false when user is null and configured', () => {
    (useAuth as Mock).mockReturnValue({
      user: null,
      isLoading: false,
      isConfigured: true,
    });

    const TestComponent = () => {
      const { isAuthenticated } = useRequireAuth();
      return <span data-testid="authenticated">{String(isAuthenticated)}</span>;
    };

    render(<TestComponent />);

    expect(screen.getByTestId('authenticated')).toHaveTextContent('false');
  });

  it('should return authenticated true when not configured (graceful degradation)', () => {
    (useAuth as Mock).mockReturnValue({
      user: null,
      isLoading: false,
      isConfigured: false,
    });

    const TestComponent = () => {
      const { isAuthenticated } = useRequireAuth();
      return <span data-testid="authenticated">{String(isAuthenticated)}</span>;
    };

    render(<TestComponent />);

    expect(screen.getByTestId('authenticated')).toHaveTextContent('true');
  });
});
