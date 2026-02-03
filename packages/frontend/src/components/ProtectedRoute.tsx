/**
 * Protected Route Component
 *
 * Wraps routes that require authentication. Redirects to login if not authenticated.
 */

import { Navigate, useLocation } from '@tanstack/react-router';
import type { ReactNode } from 'react';

import { useAuth } from '@/lib/auth';

interface ProtectedRouteProps {
  children: ReactNode;
  /** Optional fallback component while loading */
  fallback?: ReactNode;
  /** URL to redirect to when not authenticated (default: /login) */
  redirectTo?: string;
}

/**
 * Loading spinner component for auth state loading
 */
function AuthLoadingSpinner() {
  return (
    <div className="main-container">
      <div className="loading">
        <div className="spinner" />
      </div>
    </div>
  );
}

/**
 * Protected Route wrapper component
 *
 * @example
 * ```tsx
 * <ProtectedRoute>
 *   <Dashboard />
 * </ProtectedRoute>
 * ```
 */
export function ProtectedRoute({
  children,
  fallback = <AuthLoadingSpinner />,
  redirectTo = '/login',
}: ProtectedRouteProps) {
  const { user, isLoading, isConfigured } = useAuth();
  const location = useLocation();

  // Show loading state while checking authentication
  if (isLoading) {
    return <>{fallback}</>;
  }

  // If Supabase is not configured, allow access (graceful degradation)
  if (!isConfigured) {
    console.warn(
      'Supabase is not configured. Protected routes are accessible without authentication.'
    );
    return <>{children}</>;
  }

  // Redirect to login if not authenticated
  if (!user) {
    // Store the attempted URL for redirect after login
    const returnUrl = location.pathname + location.search;
    return (
      <Navigate
        to={redirectTo}
        search={{ returnUrl } as Record<string, string>}
        replace
      />
    );
  }

  // User is authenticated, render children
  return <>{children}</>;
}

/**
 * Hook to check if user is authenticated
 */
export function useRequireAuth(): { isAuthenticated: boolean; isLoading: boolean } {
  const { user, isLoading, isConfigured } = useAuth();

  return {
    isAuthenticated: !isConfigured || !!user,
    isLoading,
  };
}

export default ProtectedRoute;
