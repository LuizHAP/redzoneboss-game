/**
 * Authentication Context and Provider for Supabase Auth
 *
 * This module provides authentication state management using React Context,
 * with JWT token management, session persistence, and secure token refresh.
 */

import type { User, Session, AuthError } from '@supabase/supabase-js';
import {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  useRef,
  type ReactNode,
} from 'react';

import { env } from './env';
import { getSupabaseClient, isSupabaseConfigured } from './supabase';

import { gamePaths } from '@game/navigation/gamePaths';

/**
 * Sync user to backend after Supabase authentication
 * This creates a user record in the game database that references the Supabase user
 */
async function syncUserToBackend(userId: string): Promise<boolean> {
  try {
    const apiUrl = env.apiUrl.endsWith('/') ? env.apiUrl.slice(0, -1) : env.apiUrl;
    const response = await fetch(`${apiUrl}/users/sync`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ supabaseUserId: userId }),
    });

    if (!response.ok) {
      console.warn('[Auth] Failed to sync user to backend:', await response.json());
      return false;
    }

    console.log('[Auth] User synced to backend successfully');
    return true;
  } catch (error) {
    console.warn('[Auth] Error syncing user to backend:', error);
    return false;
  }
}

/**
 * [E2E test-auth] Deterministic identity used only when NEXT_PUBLIC_E2E_AUTH=1, so
 * Playwright can drive login/logout without Supabase. The stable UUID lets the
 * backend `/api/users/sync` upsert a matching local user (and its franchise) so
 * user-scoped data persists across the test run. Never used in production.
 */
const E2E_USER_ID = 'e2e00000-0000-4000-8000-000000000001';

/** localStorage flag so the mock session survives full page reloads (like Supabase). */
const E2E_SESSION_KEY = 'e2e-auth-session';

function e2eSessionActive(): boolean {
  try {
    return window.localStorage.getItem(E2E_SESSION_KEY) === '1';
  } catch {
    return false;
  }
}

function setE2eSessionActive(active: boolean): void {
  try {
    if (active) window.localStorage.setItem(E2E_SESSION_KEY, '1');
    else window.localStorage.removeItem(E2E_SESSION_KEY);
  } catch {
    /* ignore */
  }
}

function makeE2ESession(): { user: User; session: Session } {
  const user = {
    id: E2E_USER_ID,
    email: 'e2e@test.local',
    app_metadata: {},
    user_metadata: { username: 'e2e-tester' },
    aud: 'authenticated',
    created_at: new Date(0).toISOString(),
  } as unknown as User;
  const session = {
    access_token: 'e2e-access-token',
    refresh_token: 'e2e-refresh-token',
    expires_in: 3600,
    token_type: 'bearer',
    user,
  } as unknown as Session;
  return { user, session };
}

/**
 * Authentication state interface
 */
export interface AuthState {
  /** Current authenticated user */
  user: User | null;
  /** Current session with JWT tokens */
  session: Session | null;
  /** Whether authentication is being initialized */
  isLoading: boolean;
  /** Whether Supabase is configured */
  isConfigured: boolean;
  /** Last authentication error */
  error: AuthError | null;
  /** Whether the session has expired */
  sessionExpired: boolean;
}

/**
 * Authentication context value interface
 */
export interface AuthContextValue extends AuthState {
  /** Sign up with email and password */
  signUp: (email: string, password: string) => Promise<{ error: AuthError | null }>;
  /** Sign in with email and password */
  signIn: (email: string, password: string) => Promise<{ error: AuthError | null }>;
  /** Sign out the current user */
  signOut: () => Promise<{ error: AuthError | null }>;
  /** Refresh the current session */
  refreshSession: () => Promise<{ error: AuthError | null }>;
  /** Clear any authentication errors */
  clearError: () => void;
  /** Clear session expired flag */
  clearSessionExpired: () => void;
}

/**
 * Default authentication context value
 */
const defaultAuthContext: AuthContextValue = {
  user: null,
  session: null,
  isLoading: true,
  isConfigured: false,
  error: null,
  sessionExpired: false,
  signUp: async () => ({ error: null }),
  signIn: async () => ({ error: null }),
  signOut: async () => ({ error: null }),
  refreshSession: async () => ({ error: null }),
  clearError: () => {},
  clearSessionExpired: () => {},
};

/**
 * Authentication React Context
 */
const AuthContext = createContext<AuthContextValue>(defaultAuthContext);

/**
 * Props for the AuthProvider component
 */
interface AuthProviderProps {
  children: ReactNode;
}

/**
 * Authentication Provider Component
 *
 * Manages authentication state, session persistence, and token refresh.
 */
export function AuthProvider({ children }: AuthProviderProps) {
  const [state, setState] = useState<AuthState>({
    user: null,
    session: null,
    isLoading: true,
    // In E2E test-auth mode we report "configured" so `isAuthenticated`
    // (isConfigured && user) can become true without real Supabase creds.
    isConfigured: env.e2eAuth || isSupabaseConfigured(),
    error: null,
    sessionExpired: false,
  });

  // Track synced user IDs to avoid duplicate sync calls
  const syncedUserIds = useRef<Set<string>>(new Set());

  /**
   * Initialize authentication state from stored session
   */
  useEffect(() => {
    // [E2E test-auth] Restore the persisted mock session (survives reloads) or
    // start logged out. Skip Supabase entirely so the test run is hermetic.
    if (env.e2eAuth) {
      if (e2eSessionActive()) {
        const { user, session } = makeE2ESession();
        void syncUserToBackend(user.id);
        setState((prev) => ({ ...prev, user, session, isLoading: false }));
      } else {
        setState((prev) => ({ ...prev, user: null, session: null, isLoading: false }));
      }
      return;
    }

    if (!state.isConfigured) {
      setState((prev) => ({ ...prev, isLoading: false }));
      return;
    }

    const supabase = getSupabaseClient();

    // Get initial session
    const sessionInit = supabase.auth.getSession().then(async ({ data: { session }, error }) => {
      // Sync user to backend if we have a session
      if (session?.user?.id && !syncedUserIds.current.has(session.user.id)) {
        syncedUserIds.current.add(session.user.id);
        await syncUserToBackend(session.user.id);
      }

      setState((prev) => ({
        ...prev,
        session,
        user: session?.user ?? null,
        isLoading: false,
        error: error ?? null,
      }));
    });
    // Without this catch, a rejection here (e.g. syncUserToBackend failing) left
    // isLoading stuck at true and the app hung on the loading screen forever.
    void sessionInit.catch((err: unknown) => {
      console.error('[Auth] Failed to initialize session:', err);
      setState((prev) => ({ ...prev, isLoading: false }));
    });

    // Listen for auth state changes
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (event, session) => {
      console.log('[Auth] Auth state changed:', event);

      // Sync user to backend on sign in
      if (
        event === 'SIGNED_IN' &&
        session?.user?.id &&
        !syncedUserIds.current.has(session.user.id)
      ) {
        syncedUserIds.current.add(session.user.id);
        await syncUserToBackend(session.user.id);
      }

      // Clear synced user on sign out
      if (event === 'SIGNED_OUT') {
        syncedUserIds.current.clear();
      }

      // Handle session expiration - when token refresh fails
      const isSessionExpired = event === 'TOKEN_REFRESHED' && !session;

      setState((prev) => ({
        ...prev,
        session,
        user: session?.user ?? null,
        isLoading: false,
        sessionExpired:
          isSessionExpired || (prev.user && !session?.user ? true : prev.sessionExpired),
      }));
    });

    return () => {
      subscription.unsubscribe();
    };
  }, [state.isConfigured]);

  /**
   * Sign up with email and password
   */
  const signUp = useCallback(
    async (email: string, password: string): Promise<{ error: AuthError | null }> => {
      // [E2E test-auth] Sign-up logs straight in as the fixed test user.
      if (env.e2eAuth) {
        const { user, session } = makeE2ESession();
        setE2eSessionActive(true);
        await syncUserToBackend(user.id);
        setState((prev) => ({ ...prev, user, session, isLoading: false, error: null }));
        return { error: null };
      }

      if (!state.isConfigured) {
        const error = { message: 'Supabase is not configured', status: 500 } as AuthError;
        setState((prev) => ({ ...prev, error }));
        return { error };
      }

      setState((prev) => ({ ...prev, isLoading: true, error: null }));

      const supabase = getSupabaseClient();
      const { error } = await supabase.auth.signUp({
        email,
        password,
        options: { emailRedirectTo: `${window.location.origin}${gamePaths.entry}` },
      });

      if (error) {
        setState((prev) => ({ ...prev, isLoading: false, error }));
        return { error };
      }

      setState((prev) => ({ ...prev, isLoading: false }));
      return { error: null };
    },
    [state.isConfigured]
  );

  /**
   * Sign in with email and password
   */
  const signIn = useCallback(
    async (email: string, password: string): Promise<{ error: AuthError | null }> => {
      // [E2E test-auth] Any credentials succeed and log in the fixed test user.
      if (env.e2eAuth) {
        const { user, session } = makeE2ESession();
        setE2eSessionActive(true);
        await syncUserToBackend(user.id);
        setState((prev) => ({
          ...prev,
          user,
          session,
          isLoading: false,
          error: null,
          sessionExpired: false,
        }));
        return { error: null };
      }

      if (!state.isConfigured) {
        const error = { message: 'Supabase is not configured', status: 500 } as AuthError;
        setState((prev) => ({ ...prev, error }));
        return { error };
      }

      setState((prev) => ({ ...prev, isLoading: true, error: null, sessionExpired: false }));

      const supabase = getSupabaseClient();
      const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) {
        setState((prev) => ({ ...prev, isLoading: false, error }));
        return { error };
      }

      setState((prev) => ({ ...prev, isLoading: false, sessionExpired: false }));
      return { error: null };
    },
    [state.isConfigured]
  );

  /**
   * Sign out the current user
   */
  const signOut = useCallback(async (): Promise<{ error: AuthError | null }> => {
    // [E2E test-auth] Clear the persisted session.
    if (env.e2eAuth) {
      setE2eSessionActive(false);
      setState((prev) => ({ ...prev, user: null, session: null, isLoading: false }));
      return { error: null };
    }

    if (!state.isConfigured) {
      return { error: null };
    }

    setState((prev) => ({ ...prev, isLoading: true, error: null }));

    const supabase = getSupabaseClient();
    const { error } = await supabase.auth.signOut();

    if (error) {
      setState((prev) => ({ ...prev, isLoading: false, error }));
      return { error };
    }

    setState((prev) => ({
      ...prev,
      user: null,
      session: null,
      isLoading: false,
    }));
    return { error: null };
  }, [state.isConfigured]);

  /**
   * Refresh the current session
   */
  const refreshSession = useCallback(async (): Promise<{ error: AuthError | null }> => {
    if (!state.isConfigured) {
      return { error: null };
    }

    const supabase = getSupabaseClient();
    const { error } = await supabase.auth.refreshSession();

    if (error) {
      setState((prev) => ({ ...prev, error }));
      return { error };
    }

    return { error: null };
  }, [state.isConfigured]);

  /**
   * Clear authentication errors
   */
  const clearError = useCallback(() => {
    setState((prev) => ({ ...prev, error: null }));
  }, []);

  /**
   * Clear session expired flag
   */
  const clearSessionExpired = useCallback(() => {
    setState((prev) => ({ ...prev, sessionExpired: false }));
  }, []);

  const value: AuthContextValue = {
    ...state,
    signUp,
    signIn,
    signOut,
    refreshSession,
    clearError,
    clearSessionExpired,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

/**
 * Hook to access authentication context
 *
 * @throws Error if used outside of AuthProvider
 */
export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

export default AuthProvider;
