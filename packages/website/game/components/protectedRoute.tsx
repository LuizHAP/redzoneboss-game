/**
 * Protected Route Component
 *
 * Wraps routes that require authentication. Redirects to login if not authenticated.
 */

import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useEffect, type ReactNode } from 'react';

import { useAuth } from '@game/lib/auth';
import { gamePaths, loginWithReturnUrl } from '@game/navigation/gamePaths';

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
  redirectTo = gamePaths.login,
}: ProtectedRouteProps) {
  const { user, isLoading, isConfigured } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const mustSignIn = !isLoading && isConfigured && !user;

  useEffect(() => {
    if (!mustSignIn) return;
    const search = searchParams.toString();
    const returnUrl = search === '' ? pathname : `${pathname}?${search}`;
    router.replace(loginWithReturnUrl(returnUrl, redirectTo));
  }, [mustSignIn, pathname, searchParams, router, redirectTo]);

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
    return null;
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
