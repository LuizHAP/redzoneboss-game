import { decidedPlays, games } from '@endzone/database/schema/schema';
import type { WeekOf } from '@endzone/league/services/backgroundGameSimulation/revealWeekGames/types';
import { and, asc, desc, eq, inArray, ne } from 'drizzle-orm';

import type { GameHighlight } from './types';

import type { Database } from '@/db/connection';

/** A game of the week as the scoreboard shows it. */
export interface WeekScoreboardGame {
  id: string;
  homeScore: number;
  awayScore: number;
  quarter: number;
  timeRemaining: string;
  status: 'in_progress' | 'completed';
  lastScoringTeam?: 'home' | 'away';
  lastHighlight?: GameHighlight;
}

/** The week's decided games as far as they were revealed, the live game left out. */
export async function readWeekScoreboard(
  db: Database,
  week: WeekOf,
  liveGameId: string
): Promise<WeekScoreboardGame[]> {
  const lines = await db
    .select({
      id: games.id,
      homeScore: games.homeScore,
      awayScore: games.awayScore,
      quarter: games.quarter,
      timeRemaining: games.timeRemaining,
      status: games.status,
    })
    .from(games)
    .where(
      and(eq(games.seasonId, week.seasonId), eq(games.week, week.week), ne(games.id, liveGameId))
    )
    .orderBy(asc(games.id));
  if (lines.length === 0) return [];

  // One row per decided game: its last revealed play, or any play while none is revealed yet.
  const latest = await db
    .selectDistinctOn([decidedPlays.gameId], {
      gameId: decidedPlays.gameId,
      revealed: decidedPlays.revealed,
      highlight: decidedPlays.highlight,
      lastScoringTeam: decidedPlays.lastScoringTeam,
    })
    .from(decidedPlays)
    .where(
      inArray(
        decidedPlays.gameId,
        lines.map((line) => line.id)
      )
    )
    .orderBy(decidedPlays.gameId, desc(decidedPlays.revealed), desc(decidedPlays.ordinal));
  const latestOf = new Map(latest.map((play) => [play.gameId, play]));

  return lines.flatMap((line) => {
    const decided = latestOf.get(line.id);
    if (decided === undefined) return [];
    const last = decided.revealed ? decided : undefined;
    return {
      id: line.id,
      homeScore: line.homeScore,
      awayScore: line.awayScore,
      quarter: Math.max(1, line.quarter ?? 1),
      timeRemaining: line.timeRemaining ?? '15:00',
      status: line.status === 'completed' ? 'completed' : 'in_progress',
      ...(last?.lastScoringTeam != null ? { lastScoringTeam: last.lastScoringTeam } : {}),
      ...(last?.highlight != null ? { lastHighlight: last.highlight as GameHighlight } : {}),
    } satisfies WeekScoreboardGame;
  });
}
