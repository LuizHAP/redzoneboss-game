import { playerStats } from '@endzone/database/schema/playerStats';
import type { Database } from '@endzone/database/types';
import type { PlayerLeaderRank } from '@endzone/shared/types/playerPage';
import { and, eq, sql } from 'drizzle-orm';

import type { LeaderColumn } from '../../domains/playerPage/leaderCategories';
import { rosterOf } from '../roster/rosterOf';
import type { RosterScope } from '../roster/types';

/**
 * The player's place among the season's leaders of one category, in getTopStatLeaders' order, so
 * the page and the Standings "Players" tab agree. Null when he has none of that stat.
 */
export async function leaderRankOf(
  db: Database,
  scope: RosterScope,
  seasonId: string,
  playerId: string,
  leader: LeaderColumn
): Promise<PlayerLeaderRank | null> {
  const roster = rosterOf(db, scope);
  const stat = sql.raw(`"player_stats"."${leader.column}"`);
  const tiebreak =
    leader.tiebreak !== undefined
      ? sql`, ${sql.raw(`"player_stats"."${leader.tiebreak}"`)} desc nulls last`
      : sql``;
  const order = sql`order by ${stat} desc nulls last${tiebreak}, ${roster.lastName}, ${roster.firstName}, ${roster.id}`;
  const value = sql`coalesce(${stat}, 0)`;
  const ranked = db
    .select({
      id: roster.id,
      value: sql<number>`${value}`.mapWith(Number).as('value'),
      rank: sql<number>`row_number() over (${order})`.mapWith(Number).as('rank'),
      ranked: sql<number>`count(*) filter (where ${value} > 0) over ()`
        .mapWith(Number)
        .as('ranked'),
      leaderId: sql<string>`first_value(${roster.id}) over (${order})`.as('leader_id'),
      leaderName:
        sql<string>`first_value(${roster.firstName} || ' ' || ${roster.lastName}) over (${order})`.as(
          'leader_name'
        ),
      leaderValue: sql<number>`first_value(${value}) over (${order})`
        .mapWith(Number)
        .as('leader_value'),
    })
    .from(roster)
    .leftJoin(
      playerStats,
      and(eq(playerStats.playerId, roster.id), eq(playerStats.seasonId, seasonId))
    )
    .where(leader.position ? eq(roster.position, leader.position) : undefined)
    .as('ranked');

  const [row] = await db.select().from(ranked).where(eq(ranked.id, playerId)).limit(1);
  if (!row || row.value <= 0) return null;
  return {
    category: leader.category,
    value: row.value,
    rank: row.rank,
    ranked: row.ranked,
    leader: { id: row.leaderId, name: row.leaderName, value: row.leaderValue },
  };
}
