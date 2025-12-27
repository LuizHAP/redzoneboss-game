/**
 * Authentication Context and Provider for Supabase Auth
 *
 * This module provides authentication state management using React Context,
 * with JWT token management, session persistence, and secure token refresh.
 */

import {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  type ReactNode,
} from 'react';
import type { User, Session, AuthError } from '@supabase/supabase-js';
import { getSupabaseClient, isSupabaseConfigured } from './supabase';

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
  signUp: async () => ({ error: null }),
  signIn: async () => ({ error: null }),
  signOut: async () => ({ error: null }),
  refreshSession: async () => ({ error: null }),
  clearError: () => {},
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
    isConfigured: isSupabaseConfigured(),
    error: null,
  });

  /**
   * Initialize authentication state from stored session
   */
  useEffect(() => {
    if (!state.isConfigured) {
      setState((prev) => ({ ...prev, isLoading: false }));
      return;
    }

    const supabase = getSupabaseClient();

    // Get initial session
    supabase.auth.getSession().then(({ data: { session }, error }) => {
      setState((prev) => ({
        ...prev,
        session,
        user: session?.user ?? null,
        isLoading: false,
        error: error ?? null,
      }));
    });

    // Listen for auth state changes
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setState((prev) => ({
        ...prev,
        session,
        user: session?.user ?? null,
        isLoading: false,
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
      if (!state.isConfigured) {
        const error = { message: 'Supabase is not configured', status: 500 } as AuthError;
        setState((prev) => ({ ...prev, error }));
        return { error };
      }

      setState((prev) => ({ ...prev, isLoading: true, error: null }));

      const supabase = getSupabaseClient();
      const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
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
   * Sign out the current user
   */
  const signOut = useCallback(async (): Promise<{ error: AuthError | null }> => {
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

  const value: AuthContextValue = {
    ...state,
    signUp,
    signIn,
    signOut,
    refreshSession,
    clearError,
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
