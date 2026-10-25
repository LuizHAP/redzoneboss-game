import 'server-only';

import { featureFlags } from '@endzone/database/schema/featureFlags';
import { and, eq, inArray } from 'drizzle-orm';
import { connection } from 'next/server';

import { readConnectedProviders } from './readConnectedProviders';

import { OAUTH_PROVIDERS, oauthFlagKey } from '@game/lib/oauth/oauthProviders';
import type { OAuthProvider } from '@game/lib/oauth/types';
import { getDatabase } from '@game/server/db/database';

async function readSwitchedOn(): Promise<Set<string>> {
  try {
    const rows = await getDatabase()
      .select({ key: featureFlags.key })
      .from(featureFlags)
      .where(
        and(
          inArray(featureFlags.key, OAUTH_PROVIDERS.map(oauthFlagKey)),
          eq(featureFlags.enabled, true)
        )
      );
    return new Set(rows.map((row) => row.key));
  } catch (error) {
    console.warn(`[oauth-flags] ${error instanceof Error ? error.message : String(error)}`);
    return new Set();
  }
}

/**
 * The providers whose button shows: switched on in /admin/flags and connected in Supabase, so a
 * button never leads to a provider Supabase would refuse.
 */
export async function readOAuthProviders(): Promise<OAuthProvider[]> {
  // Read on every request, never at build time, so a switch in /admin shows on the next load.
  await connection();
  const [on, connected] = await Promise.all([readSwitchedOn(), readConnectedProviders()]);
  return OAUTH_PROVIDERS.filter(
    (provider) => on.has(oauthFlagKey(provider)) && connected.includes(provider)
  );
}
