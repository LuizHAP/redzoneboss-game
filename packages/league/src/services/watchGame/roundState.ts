import { decidedPlays, games, teams } from '@endzone/database/schema/schema';
import type { NewPlay } from '@endzone/database/schema/schema';
import type { Database } from '@endzone/database/types';
import type { PlayoffRound } from '@endzone/shared/types/season';
import { and, asc, eq, inArray } from 'drizzle-orm';

import { roundClock } from './roundClock';
import { roundScoring } from './roundScoring';
import type { WatchedGameLine, WatchedRound } from './types';
import { toHubTeamSummary } from '../../domains/hub/toHubGame/toHubTeamSummary';
import type { WeekOf } from '../backgroundGameSimulation/revealWeekGames/types';

/**
 * Who has the ball in each game: the team of its next play to show, as the single game shows it
 * (after a kickoff or a punt the last play shown is the kicking team's). None before the kickoff.
 */
async function possessions(db: Database, gameIds: string[]): Promise<Map<string, string>> {
  if (gameIds.length === 0) return new Map();
  const started = await db
    .selectDistinctOn([decidedPlays.gameId], { gameId: decidedPlays.gameId })
    .from(decidedPlays)
    .where(and(inArray(decidedPlays.gameId, gameIds), eq(decidedPlays.revealed, true)));
  const next = await db
    .selectDistinctOn([decidedPlays.gameId], { gameId: decidedPlays.gameId, row: decidedPlays.row })
    .from(decidedPlays)
    .where(and(inArray(decidedPlays.gameId, gameIds), eq(decidedPlays.revealed, false)))
    .orderBy(decidedPlays.gameId, asc(decidedPlays.ordinal));
  const shown = new Set(started.map((row) => row.gameId));
  return new Map(
    next
      .filter(({ gameId }) => shown.has(gameId))
      .map(({ gameId, row }) => [gameId, (row as NewPlay).teamId])
  );
}

/** Every game of the round where its revealed plays leave it, and the scores since `since`. */
export async function roundState(db: Database, week: WeekOf, since: number): Promise<WatchedRound> {
  const rows = await db
    .select()
    .from(games)
    .where(and(eq(games.seasonId, week.seasonId), eq(games.week, week.week)))
    .orderBy(asc(games.scheduledDate), asc(games.id));
  const teamIds = rows.flatMap((game) => [game.homeTeamId, game.awayTeamId]);
  const teamRows =
    teamIds.length === 0 ? [] : await db.select().from(teams).where(inArray(teams.id, teamIds));
  const teamOf = new Map(teamRows.map((team) => [team.id, toHubTeamSummary(team)]));
  const ball = await possessions(
    db,
    rows.map((game) => game.id)
  );
  const lines = rows.map((game): WatchedGameLine => {
    const offense = ball.get(game.id);
    return {
      id: game.id,
      home: teamOf.get(game.homeTeamId)!,
      away: teamOf.get(game.awayTeamId)!,
      homeScore: game.homeScore,
      awayScore: game.awayScore,
      quarter: Math.max(1, game.quarter),
      timeRemaining: game.timeRemaining ?? '15:00',
      possession: offense === undefined ? null : offense === game.homeTeamId ? 'home' : 'away',
      status:
        game.status === 'completed'
          ? 'completed'
          : game.status === 'in_progress'
            ? 'in_progress'
            : 'scheduled',
    };
  });
  const clock = await roundClock(db, week);
  return {
    week: week.week,
    playoffRound: (rows[0]?.playoffRound ?? 'wild_card') as PlayoffRound,
    ...clock,
    games: lines,
    scoring: await roundScoring(db, week, since),
    complete: lines.length > 0 && lines.every((line) => line.status === 'completed'),
  };
}
