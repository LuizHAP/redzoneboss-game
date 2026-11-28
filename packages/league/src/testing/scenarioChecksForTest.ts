import { games, plays, type Game } from '@endzone/database/schema/games';
import { liveGames } from '@endzone/database/schema/liveGames';
import { teamStats } from '@endzone/database/schema/seasons';
import type { Database } from '@endzone/database/types';
import { and, asc, count, eq, isNull, or } from 'drizzle-orm';
import { expect } from 'vitest';

import { parseSituation } from '../services/backgroundGameSimulation/liveGameStore/situation';
import type { ScenarioStep } from '../services/fastForward/scenario/scenarioStep/types';
import { loadGameBoxScore } from '../services/gameBoxScore/loadGameBoxScore';

export async function teamGamesForTest(db: Database, seasonId: string, teamId: string) {
  return db
    .select()
    .from(games)
    .where(
      and(
        eq(games.seasonId, seasonId),
        or(eq(games.homeTeamId, teamId), eq(games.awayTeamId, teamId))
      )
    )
    .orderBy(asc(games.week));
}

export function teamResult(game: Game, teamId: string): 'W' | 'L' | 'T' {
  const own = (game.homeTeamId === teamId ? game.homeScore : game.awayScore) ?? 0;
  const other = (game.homeTeamId === teamId ? game.awayScore : game.homeScore) ?? 0;
  return own > other ? 'W' : own < other ? 'L' : 'T';
}

export function steeredGameIds(steps: ScenarioStep[]): string[] {
  return steps.flatMap(({ step }) =>
    step.closed.kind === 'week' &&
    step.closed.team.kind === 'played' &&
    step.closed.team.steered === true
      ? [step.closed.team.gameId]
      : []
  );
}

async function playsOf(db: Database, gameId: string): Promise<number> {
  const [row] = await db.select({ n: count() }).from(plays).where(eq(plays.gameId, gameId));
  return row?.n ?? 0;
}

// What the game page shows of a steered game: its whole play-by-play, a box score, and the score
// the engine ended it with.
export async function expectSteeredGamesWhole(db: Database, gameIds: string[]): Promise<void> {
  for (const gameId of gameIds) {
    const [game] = await db.select().from(games).where(eq(games.id, gameId));
    expect(game?.status).toBe('completed');
    expect(await playsOf(db, gameId)).toBeGreaterThan(100);
    expect(await loadGameBoxScore(db, game!)).not.toBeNull();
    const [live] = await db.select().from(liveGames).where(eq(liveGames.gameId, gameId));
    const situation = parseSituation(live!.situation);
    expect(situation.seedVariation).toBeGreaterThan(0);
    expect([situation.homeScore, situation.awayScore]).toEqual([game!.homeScore, game!.awayScore]);
  }
}

// A rejected attempt leaves nothing: the record counts the games played, and a game not played has
// no plays.
export async function expectNoAttemptLeftovers(
  db: Database,
  seasonId: string,
  teamId: string
): Promise<void> {
  const teamGames = await teamGamesForTest(db, seasonId, teamId);
  const [record] = await db
    .select()
    .from(teamStats)
    .where(and(eq(teamStats.seasonId, seasonId), eq(teamStats.teamId, teamId)));
  const regularPlayed = teamGames.filter(
    (game) => game.playoffRound === null && game.status === 'completed'
  );
  expect(record!.wins + record!.losses + record!.ties).toBe(regularPlayed.length);
  const pointsFor = regularPlayed.reduce(
    (sum, game) => sum + ((game.homeTeamId === teamId ? game.homeScore : game.awayScore) ?? 0),
    0
  );
  expect(record!.pointsFor).toBe(pointsFor);
  for (const game of teamGames.filter((one) => one.status === 'scheduled')) {
    expect(await playsOf(db, game.id)).toBe(0);
  }
  const unfinished = await db
    .select({ id: games.id })
    .from(games)
    .where(
      and(eq(games.seasonId, seasonId), eq(games.status, 'in_progress'), isNull(games.playoffRound))
    );
  expect(unfinished).toEqual([]);
}
