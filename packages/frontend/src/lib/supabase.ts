/**
 * Supabase client configuration for the frontend
 *
 * This module provides a singleton Supabase client for browser-side
 * authentication and real-time subscriptions.
 */

import { createClient, SupabaseClient } from '@supabase/supabase-js';

import { env } from './env';

/**
 * Supabase client singleton instance
 */
let supabaseClient: SupabaseClient | null = null;

/**
 * Check if Supabase is configured with valid credentials
 */
export function isSupabaseConfigured(): boolean {
  return Boolean(env.supabaseUrl && env.supabaseAnonKey);
}

/**
 * Get or create the Supabase client instance
 *
 * @throws Error if Supabase is not configured
 */
export function getSupabaseClient(): SupabaseClient {
  if (!isSupabaseConfigured()) {
    throw new Error(
      'Supabase is not configured. Please set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY environment variables.'
    );
  }

  if (!supabaseClient) {
    supabaseClient = createClient(env.supabaseUrl!, env.supabaseAnonKey!, {
      auth: {
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: true,
        flowType: 'pkce',
      },
      global: {
        headers: {
          'x-app-version': '1.0.0',
        },
      },
    });
  }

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

/**
 * Convenience export for direct import
 * Note: Will throw if Supabase is not configured
 */
export const supabase = isSupabaseConfigured() ? getSupabaseClient() : null;

export default supabase;
