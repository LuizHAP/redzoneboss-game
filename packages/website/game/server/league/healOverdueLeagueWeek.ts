import 'server-only';

import { selectLeagueOwner } from '@endzone/league/repositories/leagues/leagueRows';
import { closeLeagueWeek } from '@endzone/league/services/leagues/closeLeagueWeek';

import { leagueCloseDeps } from './leagueWeekClose';
import { sendLeagueWeekClosed } from './sendLeagueWeekClosed';

import { getDatabase } from '@game/server/db/database';

// The cron is the main trigger; this closes an overdue week on the first read or action of a
// member, and does nothing when the week is not due or another trigger already holds the claim.
export async function healOverdueLeagueWeek(league: {
  id: string;
  deadlineAt: string | null;
}): Promise<{ closed: boolean }> {
  try {
    const db = getDatabase();
    const result = await closeLeagueWeek(
      db,
      { leagueId: league.id, via: 'deadline' },
      leagueCloseDeps()
    );
    if (result.status !== 'closed') return { closed: false };
    const owner = await selectLeagueOwner(db, league.id);
    if (owner !== null) {
      sendLeagueWeekClosed({ authUserId: owner.ownerId }, owner.groupId, result.closes);
    }
    return { closed: true };
  } catch (error) {
    console.error('[league-close] an overdue week was not closed:', error);
    return { closed: false };
  }
}
