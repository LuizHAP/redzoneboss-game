import type { Database } from '@endzone/database/types';
import {
  LEAGUE_CHAINED_CLOSES,
  LEAGUE_CLOSE_LEASE_SECONDS,
} from '@endzone/shared/constants/leagues';
import type { CloseVia } from '@endzone/shared/types/leagues';

import { closeOneWeek } from './closeOneWeek';
import { readLeagueState } from './readLeagueState';
import type { CloseLeagueResult, ClosedWeek, LeagueCloseDeps } from './types';
import { humansWaiting } from '../../domains/leagues/humansWaiting/humansWaiting';

export async function closeLeagueWeek(
  db: Database,
  input: { leagueId: string; via: CloseVia; now?: Date },
  deps: LeagueCloseDeps
): Promise<CloseLeagueResult> {
  const now = input.now ?? new Date();
  const first = await closeOneWeek(
    db,
    { ...input, now, leaseSeconds: LEAGUE_CLOSE_LEASE_SECONDS },
    deps
  );
  if (first.status !== 'closed') return first;

  const closes: ClosedWeek[] = [first.close];
  while (closes.length <= LEAGUE_CHAINED_CLOSES && !closes[closes.length - 1]!.completed) {
    const state = await readLeagueState(db, input.leagueId);
    if (state === null || state.league.status !== 'running') break;
    const { waiting, seatCount } = humansWaiting(state.seats, state.season, state.finishes);
    if (seatCount === 0 || waiting.length > 0) break;
    const next = await closeOneWeek(
      db,
      { leagueId: input.leagueId, via: 'all_ready', now, leaseSeconds: LEAGUE_CLOSE_LEASE_SECONDS },
      deps
    );
    if (next.status !== 'closed') break;
    closes.push(next.close);
  }
  return { status: 'closed', closes };
}
