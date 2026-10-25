import 'server-only';

import { OAUTH_PROVIDERS } from '@game/lib/oauth/oauthProviders';
import type { OAuthProvider } from '@game/lib/oauth/types';

const CACHE_MS = 60_000;
const READ_TIMEOUT_MS = 2_000;

let cached: { providers: OAuthProvider[]; until: number } | null = null;

// Supabase Auth's public settings say which providers have their credentials in place: the
// dashboard's Providers page in the real project, supabase/config.toml and its env locally.
async function readSettings(): Promise<OAuthProvider[] | null> {
  try {
    const response = await fetch(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/auth/v1/settings`, {
      headers: { apikey: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? '' },
      signal: AbortSignal.timeout(READ_TIMEOUT_MS),
      cache: 'no-store',
    });
    if (!response.ok) throw new Error(`status ${response.status}`);
    const { external } = (await response.json()) as { external?: Record<string, unknown> };
    return OAUTH_PROVIDERS.filter((provider) => external?.[provider] === true);
  } catch (error) {
    console.warn(`[oauth-settings] ${error instanceof Error ? error.message : String(error)}`);
    return null;
  }
}

/**
 * The providers connected in Supabase. A failed read keeps the last answer, or none. `fresh` asks
 * Supabase even within the cache's minute, still falling back to the last answer.
 */
export async function readConnectedProviders({
  now = Date.now(),
  fresh = false,
}: { now?: number; fresh?: boolean } = {}): Promise<OAuthProvider[]> {
  if (!fresh && cached !== null && now < cached.until) return cached.providers;
  const providers = (await readSettings()) ?? cached?.providers ?? [];
  cached = { providers, until: now + CACHE_MS };
  return providers;
}

export function forgetConnectedProviders(): void {
  cached = null;
}
