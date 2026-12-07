import { playerStats } from '@endzone/database/schema/playerStats';
import type { Database } from '@endzone/database/types';
import type { LeaderCategory } from '@endzone/shared/types/playerPage';
import { and, eq, gte, inArray, or, sql } from 'drizzle-orm';

import type { LeaderEntry } from './types';
import {
  leaderColumnOf,
  positionsOfLeaderCategory,
} from '../../domains/playerPage/leaderCategories';
import { rosterOf } from '../../repositories/roster/rosterOf';
import { rosterScopeOfSeason } from '../../repositories/roster/rosterScopeOfSeason';

export async function readCategoryLeaders(
  db: Database,
  seasonId: string,
  category: LeaderCategory,
  ownTeamId?: string
): Promise<LeaderEntry[]> {
  const leader = leaderColumnOf(category);
  const roster = rosterOf(db, await rosterScopeOfSeason(db, seasonId));
  const stat = sql.raw(`"player_stats"."${leader.column}"`);
  const value = sql<number>`coalesce(${stat}, 0)`.mapWith(Number);
  const tiebreak =
    leader.tiebreak !== undefined
      ? [sql`${sql.raw(`"player_stats"."${leader.tiebreak}"`)} desc nulls last`]
      : [];
  const ownPositions = leader.position ? [leader.position] : positionsOfLeaderCategory(category);

  const rows = await db
    .select({
      playerId: roster.id,
      firstName: roster.firstName,
      lastName: roster.lastName,
      position: roster.position,
      teamId: roster.teamId,
      photoUrl: roster.photoUrl,
      gamesPlayed: playerStats.gamesPlayed,
      value,
    })
    .from(playerStats)
    .innerJoin(roster, eq(roster.id, playerStats.playerId))
    .where(
      and(
        eq(playerStats.seasonId, seasonId),
        ownTeamId === undefined
          ? gte(playerStats.gamesPlayed, 1)
          : or(gte(playerStats.gamesPlayed, 1), eq(roster.teamId, ownTeamId)),
        leader.position ? eq(roster.position, leader.position) : undefined,
        or(
          sql`${value} > 0`,
          inArray(roster.position, ownPositions as (typeof roster.position._.data)[])
        )
      )
    )
    .orderBy(
      sql`${stat} desc nulls last`,
      ...tiebreak,
      roster.lastName,
      roster.firstName,
      roster.id
    );

  // A coach's player with a stat row but no game stays in the list, but only the first of them
  const kept = rows.filter((row, index) => {
    if (row.gamesPlayed >= 1) return true;
    return (
      rows.findIndex((other) => other.gamesPlayed < 1 && other.teamId === row.teamId) === index &&
      !rows.some((other) => other.gamesPlayed >= 1 && other.teamId === row.teamId)
    );
  });
  return kept.map((row, index) => ({ ...row, rank: index + 1 }));
}
