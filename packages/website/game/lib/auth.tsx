/**
 * Authentication Context and Provider for Supabase Auth
 *
 * This module provides authentication state management using React Context,
 * with JWT token management, session persistence, and secure token refresh.
 */

import type { User, Session, AuthError } from '@supabase/supabase-js';
import { createContext, useContext, useEffect, useState, useCallback, type ReactNode } from 'react';

import { E2E_SESSION_COOKIE, E2E_USER_ID } from './e2eIdentity';
import { env } from './env';
import { getSupabaseClient, isSupabaseConfigured } from './supabase';

import { gamePaths, loginWithReturnUrl } from '@game/navigation/gamePaths';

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
    document.cookie = active
      ? `${E2E_SESSION_COOKIE}=1; path=/; SameSite=Lax`
      : `${E2E_SESSION_COOKIE}=; path=/; max-age=0`;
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
  /** Sign up with email and password; the CAPTCHA token only when the form has one */
  signUp: (
    email: string,
    password: string,
    returnUrl?: string,
    captchaToken?: string
  ) => Promise<{ error: AuthError | null }>;
  /** Sign in with email and password; the CAPTCHA token only when the form has one */
  signIn: (
    email: string,
    password: string,
    captchaToken?: string
  ) => Promise<{ error: AuthError | null }>;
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
  const [state, setState] = useState<AuthState>(() => {
    const isConfigured = env.e2eAuth || isSupabaseConfigured();
    const e2e = env.e2eAuth ? (e2eSessionActive() ? makeE2ESession() : null) : undefined;
    return {
      user: e2e?.user ?? null,
      session: e2e?.session ?? null,
      isLoading: env.e2eAuth ? false : isConfigured,
      // In E2E test-auth mode we report "configured" so `isAuthenticated`
      // (isConfigured && user) can become true without real Supabase creds.
      isConfigured,
      error: null,
      sessionExpired: false,
    };
  });

  /**
   * Initialize authentication state from stored session
   */
  useEffect(() => {
    // [E2E test-auth] The persisted mock session (survives reloads) is the initial state; skip
    // Supabase entirely so the test run is hermetic.
    if (env.e2eAuth || !state.isConfigured) {
      return;
    }

    const supabase = getSupabaseClient();

    // Get initial session
    const sessionInit = supabase.auth.getSession().then(({ data: { session }, error }) => {
      setState((prev) => ({
        ...prev,
        session,
        user: session?.user ?? null,
        isLoading: false,
        error: error ?? null,
      }));
    });
    // Without this catch, a rejection here (e.g. a network failure on cold start) left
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
    async (
      email: string,
      password: string,
      returnUrl?: string,
      captchaToken?: string
    ): Promise<{ error: AuthError | null }> => {
      // [E2E test-auth] Sign-up logs straight in as the fixed test user.
      if (env.e2eAuth) {
        const { user, session } = makeE2ESession();
        setE2eSessionActive(true);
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
        options: {
          emailRedirectTo: `${window.location.origin}${
            returnUrl === undefined
              ? gamePaths.authConfirm
              : loginWithReturnUrl(returnUrl, gamePaths.authConfirm)
          }`,
          ...(captchaToken === undefined ? {} : { captchaToken }),
        },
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
    async (
      email: string,
      password: string,
      captchaToken?: string
    ): Promise<{ error: AuthError | null }> => {
      // [E2E test-auth] Any credentials succeed and log in the fixed test user.
      if (env.e2eAuth) {
        const { user, session } = makeE2ESession();
        setE2eSessionActive(true);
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
        ...(captchaToken === undefined ? {} : { options: { captchaToken } }),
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
