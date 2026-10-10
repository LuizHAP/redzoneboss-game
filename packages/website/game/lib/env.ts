export interface EnvConfig {
  /** API base URL for backend communication */
  apiUrl: string;
  /** Current environment mode */
  mode: 'development' | 'production' | 'test';
  /** Whether running in development mode */
  isDev: boolean;
  /** Whether running in production mode */
  isProd: boolean;
  /** Supabase URL (if configured) */
  supabaseUrl?: string;
  /** Supabase anonymous key (if configured) */
  supabaseAnonKey?: string;
  /**
   * E2E test-auth mode. When true (NEXT_PUBLIC_E2E_AUTH=1), the AuthProvider uses a
   * deterministic in-memory session instead of Supabase so Playwright can drive
   * login/logout hermetically. NEVER enabled in production builds.
   */
  e2eAuth: boolean;
}

const DEFAULT_API_URL = 'http://localhost:3001/api';

function presentOrUndefined(value: string | undefined): string | undefined {
  return value !== undefined && value !== '' ? value : undefined;
}

// Next inlines a NEXT_PUBLIC_ variable into the browser bundle only where it is written out in full.
const apiUrl = presentOrUndefined(process.env.NEXT_PUBLIC_API_URL);
const supabaseUrl = presentOrUndefined(process.env.NEXT_PUBLIC_SUPABASE_URL);
const supabaseAnonKey = presentOrUndefined(process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY);
const mode = (process.env.NODE_ENV ?? 'development') as EnvConfig['mode'];

export const env: EnvConfig = {
  apiUrl: apiUrl ?? DEFAULT_API_URL,
  mode,
  isDev: mode === 'development',
  isProd: mode === 'production',
  e2eAuth: process.env.NEXT_PUBLIC_E2E_AUTH === '1',
  ...(supabaseUrl !== undefined ? { supabaseUrl } : {}),
  ...(supabaseAnonKey !== undefined ? { supabaseAnonKey } : {}),
};

/**
 * Helper to get API endpoint URL
 */
export function getApiUrlSync(endpoint: string): string {
  const baseUrl = env.apiUrl.endsWith('/') ? env.apiUrl.slice(0, -1) : env.apiUrl;
  const path = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
  return `${baseUrl}${path}`;
}

export default env;
