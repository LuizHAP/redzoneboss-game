import { REAL_LEAGUE_IDENTITY } from './realLeagueIdentity';
import type { LeagueIdentity } from './types';

import { createApiClient } from '@/lib/supabase/api';

const CACHE_MS = 15_000;

let cached: { identity: LeagueIdentity; until: number } | null = null;

interface LeagueIdentityRow {
  league_name: string;
  league_short_name: string;
  afc_name: string;
  nfc_name: string;
  afc_full_name: string;
  nfc_full_name: string;
  final_game_name: string;
}

function toLeagueIdentity(row: LeagueIdentityRow): LeagueIdentity {
  return {
    leagueName: row.league_name,
    leagueShortName: row.league_short_name,
    conferenceNames: { AFC: row.afc_name, NFC: row.nfc_name },
    conferenceFullNames: { AFC: row.afc_full_name, NFC: row.nfc_full_name },
    finalGameName: row.final_game_name,
  };
}

async function readRow(): Promise<LeagueIdentity> {
  try {
    const { data, error } = await createApiClient()
      .from('league_identity')
      .select(
        'league_name, league_short_name, afc_name, nfc_name, afc_full_name, nfc_full_name, final_game_name'
      )
      .eq('id', 'default')
      .maybeSingle<LeagueIdentityRow>();
    return error === null && data !== null ? toLeagueIdentity(data) : REAL_LEAGUE_IDENTITY;
  } catch {
    return REAL_LEAGUE_IDENTITY;
  }
}

export async function readLeagueIdentity(now: number = Date.now()): Promise<LeagueIdentity> {
  if (cached !== null && now < cached.until) {
    return cached.identity;
  }
  const identity = await readRow();
  cached = { identity, until: now + CACHE_MS };
  return identity;
}

export function forgetLeagueIdentity(): void {
  cached = null;
}
