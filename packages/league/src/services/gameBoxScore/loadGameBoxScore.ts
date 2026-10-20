import { plays, teamGameStats } from '@endzone/database/schema/schema';
import type { Database } from '@endzone/database/types';
import { and, count, eq } from 'drizzle-orm';

import type { GameBoxScore, GameBoxScoreTeam } from './types';

type StoredTeamStats = typeof teamGameStats.$inferSelect;

/** The box score a finished game stored, with the punts counted from its plays (none stored). */
export async function loadGameBoxScore(
  db: Database,
  game: { id: string; homeTeamId: string; awayTeamId: string }
): Promise<GameBoxScore | null> {
  const [stored, punts] = await Promise.all([
    db.select().from(teamGameStats).where(eq(teamGameStats.gameId, game.id)),
    db
      .select({ teamId: plays.teamId, punts: count() })
      .from(plays)
      .where(and(eq(plays.gameId, game.id), eq(plays.playType, 'punt')))
      .groupBy(plays.teamId),
  ]);

  const home = stored.find((row) => row.teamId === game.homeTeamId);
  const away = stored.find((row) => row.teamId === game.awayTeamId);
  if (!home || !away) return null;

  const puntsBy = (teamId: string) => punts.find((row) => row.teamId === teamId)?.punts ?? 0;
  return {
    home: teamBoxScore(home, puntsBy(home.teamId)),
    away: teamBoxScore(away, puntsBy(away.teamId)),
  };
}

function teamBoxScore(row: StoredTeamStats, punts: number): GameBoxScoreTeam {
  return {
    totalYards: row.totalYards,
    passingYards: row.passingYards,
    rushingYards: row.rushingYards,
    turnovers: row.turnovers,
    firstDowns: row.firstDowns,
    fieldGoalsMade: row.fieldGoalsMade,
    fieldGoalsAttempted: row.fieldGoalsAttempted,
    possessions: row.possessions,
    punts,
  };
}
