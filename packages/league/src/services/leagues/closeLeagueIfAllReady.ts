import type { Database } from '@endzone/database/types';

import { closeLeagueWeek } from './closeLeagueWeek';
import { readLeagueState } from './readLeagueState';
import type { CloseLeagueResult, LeagueCloseDeps } from './types';
import { humansWaiting } from '../../domains/leagues/humansWaiting/humansWaiting';

export async function closeLeagueIfAllReady(
  db: Database,
  input: { leagueId: string; now?: Date },
  deps: LeagueCloseDeps
): Promise<CloseLeagueResult | { status: 'waiting' }> {
  const state = await readLeagueState(db, input.leagueId);
  if (state === null || state.league.status !== 'running') return { status: 'not_running' };
  const { waiting, seatCount } = humansWaiting(state.seats, state.season, state.finishes);
  if (seatCount === 0 || waiting.length > 0) return { status: 'waiting' };
  return closeLeagueWeek(
    db,
    { leagueId: input.leagueId, via: 'all_ready', ...(input.now ? { now: input.now } : {}) },
    deps
  );
}
