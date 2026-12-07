import type { Database } from '@endzone/database/types';
import type { LeaderCategory } from '@endzone/shared/types/playerPage';
import { and, asc, desc, eq, inArray } from 'drizzle-orm';

import type { LeaderEntry } from './types';
import {
  leaderColumnOf,
  positionsOfLeaderCategory,
} from '../../domains/playerPage/leaderCategories';
import { rosterOf } from '../../repositories/roster/rosterOf';
import { rosterScopeOfSeason } from '../../repositories/roster/rosterScopeOfSeason';

export async function readOwnFallback(
  db: Database,
  seasonId: string,
  teamId: string,
  category: LeaderCategory
): Promise<LeaderEntry | null> {
  const roster = rosterOf(db, await rosterScopeOfSeason(db, seasonId));
  const leader = leaderColumnOf(category);
  const positions = leader.position ? [leader.position] : positionsOfLeaderCategory(category);

  const [player] = await db
    .select({
      playerId: roster.id,
      firstName: roster.firstName,
      lastName: roster.lastName,
      position: roster.position,
      teamId: roster.teamId,
      photoUrl: roster.photoUrl,
    })
    .from(roster)
    .where(
      and(
        eq(roster.teamId, teamId),
        eq(roster.status, 'active'),
        inArray(roster.position, positions as (typeof roster.position._.data)[])
      )
    )
    .orderBy(desc(roster.overallRating), asc(roster.id))
    .limit(1);

  return player ? { ...player, gamesPlayed: 0, value: 0, rank: null } : null;
}
