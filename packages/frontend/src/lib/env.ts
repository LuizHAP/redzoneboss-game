/**
 * Environment variable management for the frontend
 *
 * This module provides type-safe access to environment variables
 * using Vite's import.meta.env feature.
 */

/**
 * Environment configuration schema
 */
export interface EnvConfig {
  /** API base URL for backend communication */
  apiUrl: string;
  /** Current environment mode */
  mode: 'development' | 'production' | 'test';
  /** Whether running in development mode */
  isDev: boolean;
  /** Whether running in production mode */
  isProd: boolean;
  /** Base URL for the app */
  baseUrl: string;
  /** Supabase URL (if configured) */
  supabaseUrl?: string;
  /** Supabase anonymous key (if configured) */
  supabaseAnonKey?: string;
}

/**
 * Parse and validate environment variables
 */
function getEnvConfig(): EnvConfig {
  const mode = import.meta.env.MODE as 'development' | 'production' | 'test';

  return {
    apiUrl: import.meta.env.VITE_API_URL || 'http://localhost:3001/api',
    mode,
    isDev: import.meta.env.DEV,
    isProd: import.meta.env.PROD,
    baseUrl: import.meta.env.BASE_URL || '/',
    supabaseUrl: import.meta.env.VITE_SUPABASE_URL,
    supabaseAnonKey: import.meta.env.VITE_SUPABASE_ANON_KEY,
  };
}

/**
 * Validated environment configuration
 */
export const env = getEnvConfig();

/**
 * Helper to get API endpoint URL
 */
export function getApiUrl(endpoint: string): string {
  const baseUrl = env.apiUrl.endsWith('/') ? env.apiUrl.slice(0, -1) : env.apiUrl;
  const path = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
  return `${baseUrl}${path}`;
}

/**
 * Check if a feature is enabled
 */
export function isFeatureEnabled(featureName: string): boolean {
  const envKey = `VITE_FEATURE_${featureName.toUpperCase()}`;
  const value = (import.meta.env as Record<string, string>)[envKey];
  return value === 'true' || value === '1';
}

export default env;
