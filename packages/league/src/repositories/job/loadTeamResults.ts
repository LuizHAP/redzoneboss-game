import { games } from '@endzone/database/schema/games';
import type { Database } from '@endzone/database/types';
import { and, asc, eq, lt, or } from 'drizzle-orm';

export interface TeamResult {
  gameId: string;
  week: number;
  home: boolean;
  opponentId: string;
  pointsFor: number;
  pointsAgainst: number;
}

export async function loadTeamResults(
  db: Database,
  seasonId: string,
  teamId: string,
  beforeWeek: number
): Promise<TeamResult[]> {
  const rows = await db
    .select()
    .from(games)
    .where(
      and(
        eq(games.seasonId, seasonId),
        eq(games.status, 'completed'),
        lt(games.week, beforeWeek),
        or(eq(games.homeTeamId, teamId), eq(games.awayTeamId, teamId))
      )
    )
    .orderBy(asc(games.week));
  return rows.map((row) => {
    const home = row.homeTeamId === teamId;
    return {
      gameId: row.id,
      week: row.week,
      home,
      opponentId: home ? row.awayTeamId : row.homeTeamId,
      pointsFor: home ? row.homeScore : row.awayScore,
      pointsAgainst: home ? row.awayScore : row.homeScore,
    };
  });
}
