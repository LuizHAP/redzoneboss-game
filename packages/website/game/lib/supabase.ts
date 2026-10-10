import { createBrowserClient } from '@supabase/ssr';
import type { SupabaseClient } from '@supabase/supabase-js';

import { env } from './env';

let supabaseClient: SupabaseClient | null = null;

/**
 * Check if Supabase is configured with valid credentials
 */
export function isSupabaseConfigured(): boolean {
  return env.supabaseUrl !== undefined && env.supabaseAnonKey !== undefined;
}

// The session lives in cookies, not localStorage, so the site's server components can read it
// to label their button.
export function getSupabaseClient(): SupabaseClient {
  if (env.supabaseUrl === undefined || env.supabaseAnonKey === undefined) {
    throw new Error(
      'Supabase is not configured. Please set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY.'
    );
  }

  supabaseClient ??= createBrowserClient(env.supabaseUrl, env.supabaseAnonKey, {
    global: {
      headers: {
        'x-app-version': '1.0.0',
      },
    },
  });

  return supabaseClient;
}

/**
 * Get Supabase client if configured, otherwise return null
 * Use this for optional Supabase features
 */
export function getSupabaseClientOptional(): SupabaseClient | null {
  if (!isSupabaseConfigured()) {
    return null;
  }
  return getSupabaseClient();
}
