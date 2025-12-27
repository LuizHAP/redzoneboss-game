/**
 * Supabase-related types shared between frontend and backend
 *
 * This module provides common type definitions for Supabase
 * authentication and user management.
 */

/**
 * Supabase User metadata structure
 */
export interface UserMetadata {
  /** User's display name */
  displayName?: string;
  /** User's avatar URL */
  avatarUrl?: string;
  /** User's preferred timezone */
  timezone?: string;
  /** When the user completed onboarding */
  onboardedAt?: string;
}

/**
 * Supabase User profile (from auth.users)
 */
export interface SupabaseUser {
  /** Unique user identifier */
  id: string;
  /** User's email address */
  email?: string;
  /** When the email was confirmed */
  emailConfirmedAt?: string;
  /** User's phone number */
  phone?: string;
  /** When the phone was confirmed */
  phoneConfirmedAt?: string;
  /** When the user was created */
  createdAt: string;
  /** When the user was last updated */
  updatedAt?: string;
  /** When the user last signed in */
  lastSignInAt?: string;
  /** User metadata */
  userMetadata?: UserMetadata;
  /** App-specific metadata (set by admin) */
  appMetadata?: Record<string, unknown>;
}

/**
 * Supabase Session information
 */
export interface SupabaseSession {
  /** Access token (JWT) */
  accessToken: string;
  /** Token type (usually "bearer") */
  tokenType: string;
  /** When the token expires (Unix timestamp) */
  expiresIn: number;
  /** When the token expires (ISO string) */
  expiresAt?: string;
  /** Refresh token for obtaining new access tokens */
  refreshToken: string;
  /** The authenticated user */
  user: SupabaseUser;
}

/**
 * Authentication state
 */
export type AuthState =
  | { status: 'loading' }
  | { status: 'authenticated'; user: SupabaseUser; session: SupabaseSession }
  | { status: 'unauthenticated' }
  | { status: 'error'; error: string };

/**
 * Authentication provider options
 */
export type AuthProvider =
  | 'google'
  | 'github'
  | 'discord'
  | 'twitter'
  | 'facebook'
  | 'apple'
  | 'azure'
  | 'bitbucket'
  | 'gitlab'
  | 'linkedin'
  | 'notion'
  | 'slack'
  | 'spotify'
  | 'twitch'
  | 'workos'
  | 'zoom';

/**
 * Sign up request data
 */
export interface SignUpRequest {
  /** User's email */
  email: string;
  /** User's password */
  password: string;
  /** Optional user metadata */
  metadata?: UserMetadata;
}

/**
 * Sign in request data (email/password)
 */
export interface SignInRequest {
  /** User's email */
  email: string;
  /** User's password */
  password: string;
}

/**
 * OAuth sign in request
 */
export interface OAuthSignInRequest {
  /** OAuth provider */
  provider: AuthProvider;
  /** URL to redirect after authentication */
  redirectTo?: string;
  /** OAuth scopes to request */
  scopes?: string;
}

/**
 * Password reset request
 */
export interface PasswordResetRequest {
  /** User's email */
  email: string;
  /** URL to redirect for password reset */
  redirectTo?: string;
}

/**
 * Update password request
 */
export interface UpdatePasswordRequest {
  /** New password */
  password: string;
}

/**
 * Update user request
 */
export interface UpdateUserRequest {
  /** New email (requires confirmation) */
  email?: string;
  /** New password */
  password?: string;
  /** Updated user metadata */
  metadata?: Partial<UserMetadata>;
}

/**
 * Authentication result
 */
export interface AuthResult {
  /** Whether the operation succeeded */
  success: boolean;
  /** User data (if authenticated) */
  user?: SupabaseUser;
  /** Session data (if authenticated) */
  session?: SupabaseSession;
  /** Error message (if failed) */
  error?: string;
  /** Error code (if failed) */
  errorCode?: string;
}

/**
 * Supabase database types placeholder
 * This should be generated using Supabase CLI: npx supabase gen types typescript
 */
export interface Database {
  public: {
    Tables: {
      // Add your table definitions here after running Supabase type generation
      // Example:
      // users: {
      //   Row: { id: string; email: string; created_at: string };
      //   Insert: { id?: string; email: string; created_at?: string };
      //   Update: { id?: string; email?: string; created_at?: string };
      // };
    };
    Views: {
      // Add your view definitions here
    };
    Functions: {
      // Add your function definitions here
    };
    Enums: {
      // Add your enum definitions here
    };
  };
}

/**
 * Helper type to extract Row type from a table
 */
export type TableRow<T extends keyof Database['public']['Tables']> =
  Database['public']['Tables'][T]['Row'];

/**
 * Helper type to extract Insert type from a table
 */
export type TableInsert<T extends keyof Database['public']['Tables']> =
  Database['public']['Tables'][T]['Insert'];

/**
 * Helper type to extract Update type from a table
 */
export type TableUpdate<T extends keyof Database['public']['Tables']> =
  Database['public']['Tables'][T]['Update'];
