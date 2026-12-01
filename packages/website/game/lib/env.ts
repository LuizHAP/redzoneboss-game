export interface EnvConfig {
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
  /** Cloudflare Turnstile's public key; without it the account forms show no CAPTCHA */
  turnstileSiteKey?: string;
}

function presentOrUndefined(value: string | undefined): string | undefined {
  return value !== undefined && value !== '' ? value : undefined;
}

// Next inlines a NEXT_PUBLIC_ variable into the browser bundle only where it is written out in full.
const supabaseUrl = presentOrUndefined(process.env.NEXT_PUBLIC_SUPABASE_URL);
const supabaseAnonKey = presentOrUndefined(process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY);
const turnstileSiteKey = presentOrUndefined(process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY);
const mode = (process.env.NODE_ENV ?? 'development') as EnvConfig['mode'];

export const env: EnvConfig = {
  mode,
  isDev: mode === 'development',
  isProd: mode === 'production',
  e2eAuth: process.env.NEXT_PUBLIC_E2E_AUTH === '1',
  ...(supabaseUrl !== undefined ? { supabaseUrl } : {}),
  ...(supabaseAnonKey !== undefined ? { supabaseAnonKey } : {}),
  ...(turnstileSiteKey !== undefined ? { turnstileSiteKey } : {}),
};

export default env;
