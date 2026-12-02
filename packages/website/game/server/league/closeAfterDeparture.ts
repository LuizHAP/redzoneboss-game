import 'server-only';

import { selectLeagueByGroup } from '@endzone/league/repositories/leagues/leagueRows';
import { closeLeagueIfAllReady } from '@endzone/league/services/leagues/closeLeagueIfAllReady';

import { leagueCloseDeps } from './leagueWeekClose';
import { sendLeagueWeekClosed } from './sendLeagueWeekClosed';

import type { AnalyticsPerson } from '@game/server/analytics/types';
import { getDatabase } from '@game/server/db/database';

// A member who leaves or is removed may have been the one human the week was waiting for.
export async function closeAfterDeparture(person: AnalyticsPerson, groupId: string): Promise<void> {
  try {
    const db = getDatabase();
    const league = await selectLeagueByGroup(db, groupId);
    if (league === null || league.status !== 'running') return;
    const result = await closeLeagueIfAllReady(db, { leagueId: league.id }, leagueCloseDeps());
    if (result.status === 'closed') sendLeagueWeekClosed(person, groupId, result.closes);
  } catch (error) {
    console.error('[league-close] a week was not closed after a departure:', error);
  }
}
