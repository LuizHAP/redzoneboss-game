import { careers } from '@endzone/database/schema/careers';
import { seasons, teamStats } from '@endzone/database/schema/seasons';
import type { Database } from '@endzone/database/types';
import { and, desc, eq } from 'drizzle-orm';

export interface LeagueWorld {
  careerId: string;
  seasonId: string;
  status: string;
  currentWeek: number;
  totalWeeks: number;
}

export async function selectLeagueWorld(
  db: Database,
  leagueId: string
): Promise<LeagueWorld | null> {
  const [row] = await db
    .select({
      careerId: careers.id,
      seasonId: seasons.id,
      status: seasons.status,
      currentWeek: seasons.currentWeek,
      totalWeeks: seasons.totalWeeks,
    })
    .from(careers)
    .innerJoin(seasons, eq(seasons.careerId, careers.id))
    .where(eq(careers.leagueId, leagueId))
    .orderBy(desc(seasons.year))
    .limit(1);
  return row === undefined ? null : { ...row, currentWeek: row.currentWeek ?? 0 };
}

export async function selectChampion(db: Database, seasonId: string): Promise<string | null> {
  const [row] = await db
    .select({ teamId: teamStats.teamId })
    .from(teamStats)
    .where(and(eq(teamStats.seasonId, seasonId), eq(teamStats.playoffFinish, 'champion')))
    .limit(1);
  return row?.teamId ?? null;
}

export async function selectClubFinishes(
  db: Database,
  seasonId: string
): Promise<Record<string, { playoffSeed: number | null; playoffFinish: string | null }>> {
  const rows = await db
    .select({
      teamId: teamStats.teamId,
      playoffSeed: teamStats.playoffSeed,
      playoffFinish: teamStats.playoffFinish,
    })
    .from(teamStats)
    .where(eq(teamStats.seasonId, seasonId));
  return Object.fromEntries(
    rows.map((row) => [
      row.teamId,
      { playoffSeed: row.playoffSeed, playoffFinish: row.playoffFinish },
    ])
  );
}
