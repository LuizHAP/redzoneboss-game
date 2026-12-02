import { careers } from '@endzone/database/schema/careers';
import { leagueSeats } from '@endzone/database/schema/leagues';
import { seasons } from '@endzone/database/schema/seasons';
import type { Database } from '@endzone/database/types';
import { asc, eq } from 'drizzle-orm';

export async function readHumanTeams(db: Database, seasonId: string): Promise<string[]> {
  const rows = await db
    .select({ teamId: leagueSeats.teamId })
    .from(seasons)
    .innerJoin(careers, eq(careers.id, seasons.careerId))
    .innerJoin(leagueSeats, eq(leagueSeats.leagueId, careers.leagueId))
    .where(eq(seasons.id, seasonId))
    .orderBy(asc(leagueSeats.teamId));
  return rows.map((row) => row.teamId);
}
