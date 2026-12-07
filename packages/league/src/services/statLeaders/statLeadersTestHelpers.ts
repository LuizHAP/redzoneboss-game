import { players } from '@endzone/database/schema/players';
import { playerStats } from '@endzone/database/schema/playerStats';
import type { Database } from '@endzone/database/types';
import type { LeaderCategory } from '@endzone/shared/types/playerPage';
import { and, desc, eq } from 'drizzle-orm';

import { leaderColumnOf } from '../../domains/playerPage/leaderCategories';

export async function playersOf(db: Database, teamId: string, position: string) {
  return db
    .select({ id: players.id, lastName: players.lastName, firstName: players.firstName })
    .from(players)
    .where(and(eq(players.teamId, teamId), eq(players.position, position as 'QB')))
    .orderBy(desc(players.overallRating), players.id);
}

const camelCase = (column: string) => column.replace(/_(\w)/g, (_, c: string) => c.toUpperCase());

export function statKeyOf(category: LeaderCategory) {
  return camelCase(leaderColumnOf(category).column) as keyof typeof playerStats.$inferInsert;
}

export async function giveStat(
  db: Database,
  seasonId: string,
  playerId: string,
  stats: Partial<typeof playerStats.$inferInsert>
) {
  await db.insert(playerStats).values({ gamesPlayed: 1, ...stats, playerId, seasonId });
}
