import { coachFirings } from '@endzone/database/schema/coachFirings';
import { leagueNews } from '@endzone/database/schema/leagueNews';
import { players } from '@endzone/database/schema/players';
import { playerStats } from '@endzone/database/schema/playerStats';
import { seasonCards } from '@endzone/database/schema/seasonCards';
import { teamStats } from '@endzone/database/schema/seasons';
import type { Database } from '@endzone/database/types';
import { inArray } from 'drizzle-orm';

import type { CareerScope } from './types';

export async function deleteSeasonRows(tx: Database, scope: CareerScope): Promise<void> {
  const rookies = tx
    .select({ id: players.id })
    .from(players)
    .where(inArray(players.careerId, scope.careerIds));
  await tx.delete(seasonCards).where(inArray(seasonCards.careerId, scope.careerIds));
  await tx.delete(coachFirings).where(inArray(coachFirings.seasonId, scope.seasonIds));
  await tx.delete(teamStats).where(inArray(teamStats.seasonId, scope.seasonIds));
  await tx.delete(leagueNews).where(inArray(leagueNews.seasonId, scope.seasonIds));
  await tx.delete(playerStats).where(inArray(playerStats.seasonId, scope.seasonIds));
  await tx.delete(playerStats).where(inArray(playerStats.playerId, rookies));
}
