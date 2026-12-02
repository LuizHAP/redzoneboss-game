import type { Database } from '@endzone/database/types';
import { LEAGUE_CLOSE_BATCH } from '@endzone/shared/constants/leagues';

import { closeLeagueWeek } from './closeLeagueWeek';
import type { ClosedWeek, LeagueCloseDeps } from './types';
import { selectDueLeagues } from '../../repositories/leagues/leagueRows';
import { countSeats } from '../../repositories/leagues/leagueSeatRows';

const DUE_WINDOW = 50;

export interface DueClosing {
  leagueId: string;
  closes: ClosedWeek[];
}

export async function closeDueLeagues(
  db: Database,
  now: Date,
  deps: LeagueCloseDeps
): Promise<{ closed: number; pending: number; leagues: DueClosing[] }> {
  const due = await selectDueLeagues(db, now, DUE_WINDOW);
  const withSeats: typeof due = [];
  for (const league of due) {
    if ((await countSeats(db, league.id)) > 0) withSeats.push(league);
  }

  const leagues: DueClosing[] = [];
  let attempted = 0;
  for (const league of withSeats.slice(0, LEAGUE_CLOSE_BATCH)) {
    attempted += 1;
    try {
      const result = await closeLeagueWeek(db, { leagueId: league.id, via: 'deadline', now }, deps);
      if (result.status === 'closed') leagues.push({ leagueId: league.id, closes: result.closes });
    } catch (error) {
      console.error('[league-close] a due league was not closed:', error);
    }
  }
  return { closed: leagues.length, pending: withSeats.length - attempted, leagues };
}
