/**
 * Environment variable management for the frontend
 *
 * This module provides type-safe access to environment variables
 * using Vite's import.meta.env feature.
 */

import { discoverBackendPort } from '@endzone/shared/utils/port-discovery-browser';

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
  /**
   * E2E test-auth mode. When true (VITE_E2E_AUTH=1), the AuthProvider uses a
   * deterministic in-memory session instead of Supabase so Playwright can drive
   * login/logout hermetically. NEVER enabled in production builds.
   */
  e2eAuth: boolean;
}

/**
 * Parse and validate environment variables
 */
async function getEnvConfig(): Promise<EnvConfig> {
  const mode = import.meta.env.MODE as 'development' | 'production' | 'test';

  const explicitApiUrl = import.meta.env.VITE_API_URL;

  let apiUrl: string;
  if (explicitApiUrl) {
    apiUrl = explicitApiUrl;
  } else if (mode === 'development') {
    try {
      const portInfo = await discoverBackendPort();
      apiUrl = portInfo.apiUrl;
    } catch {
      apiUrl = 'http://localhost:3001/api';
    }
  } else {
    apiUrl = 'http://localhost:3001/api';
  }

  return {
    apiUrl,
    mode,
    isDev: import.meta.env.DEV,
    isProd: import.meta.env.PROD,
    baseUrl: import.meta.env.BASE_URL || '/',
    e2eAuth: import.meta.env.VITE_E2E_AUTH === '1',
    ...(import.meta.env.VITE_SUPABASE_URL
      ? { supabaseUrl: import.meta.env.VITE_SUPABASE_URL }
      : {}),
    ...(import.meta.env.VITE_SUPABASE_ANON_KEY
      ? { supabaseAnonKey: import.meta.env.VITE_SUPABASE_ANON_KEY }
      : {}),
  };
}

/**
 * Validated environment configuration (async for port discovery)
 */
export const envPromise = getEnvConfig();

/**
 * Validated environment configuration - use this for sync access
 * Falls back to default if port discovery fails
 */
export const env: EnvConfig = {
  apiUrl: import.meta.env.VITE_API_URL || 'http://localhost:3001/api',
  mode: import.meta.env.MODE as 'development' | 'production' | 'test',
  isDev: import.meta.env.DEV,
  isProd: import.meta.env.PROD,
  baseUrl: import.meta.env.BASE_URL || '/',
  e2eAuth: import.meta.env.VITE_E2E_AUTH === '1',
  ...(import.meta.env.VITE_SUPABASE_URL ? { supabaseUrl: import.meta.env.VITE_SUPABASE_URL } : {}),
  ...(import.meta.env.VITE_SUPABASE_ANON_KEY
    ? { supabaseAnonKey: import.meta.env.VITE_SUPABASE_ANON_KEY }
    : {}),
};

/**
 * Helper to get API endpoint URL
 */
export function getApiUrlSync(endpoint: string): string {
  const baseUrl = env.apiUrl.endsWith('/') ? env.apiUrl.slice(0, -1) : env.apiUrl;
  const path = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
  return `${baseUrl}${path}`;
}

/**
 * Get dynamic API URL (requires async call for port discovery)
 */
export async function getDynamicApiUrl(): Promise<string> {
  const config = await envPromise;
  return config.apiUrl;
}

/**
 * Get API URL for a specific endpoint with dynamic port discovery
 */
export async function getDynamicApiEndpointUrl(endpoint: string): Promise<string> {
  const config = await envPromise;
  const baseUrl = config.apiUrl.endsWith('/') ? config.apiUrl.slice(0, -1) : config.apiUrl;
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
