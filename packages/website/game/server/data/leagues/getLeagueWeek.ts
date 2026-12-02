import 'server-only';

import { loadLeagueWeek } from '@endzone/league/services/leagues/loadLeagueWeek';
import type { LeagueWeekView } from '@endzone/shared/types/leagues';

import { getDatabase } from '@game/server/db/database';
import type { VerifiedPlayer } from '@game/server/session/types';

export async function getLeagueWeek(player: VerifiedPlayer): Promise<LeagueWeekView | null> {
  const league = player.career?.league;
  if (league === undefined) return null;
  return loadLeagueWeek(getDatabase(), { userId: player.userId, leagueId: league.id });
}
