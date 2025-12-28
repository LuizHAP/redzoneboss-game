/**
 * Library exports
 *
 * This barrel file provides clean imports for all lib modules.
 * Import from '@/lib' for convenient access to utilities, auth, and configs.
 *
 * @module lib
 *
 * @example
 * // Import utilities
 * import { cn } from '@/lib';
 *
 * // Import auth
 * import { useAuth, AuthProvider } from '@/lib';
 *
 * // Import environment config
 * import { env, getApiUrl } from '@/lib';
 */

// Utils
export { cn } from './utils';

// Environment
export { env, getApiUrl, isFeatureEnabled, type EnvConfig } from './env';

// Supabase
export {
  supabase,
  getSupabaseClient,
  getSupabaseClientOptional,
  isSupabaseConfigured,
} from './supabase';

// Auth
export {
  AuthProvider,
  useAuth,
  type AuthState,
  type AuthContextValue,
} from './auth';

// Franchise
export {
  FranchiseProvider,
  useFranchise,
  type SelectedFranchise,
  type FranchiseState,
  type FranchiseContextValue,
} from './franchise';
