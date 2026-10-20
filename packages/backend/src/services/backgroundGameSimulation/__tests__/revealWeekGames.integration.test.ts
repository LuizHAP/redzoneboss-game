import {
  decidedPlays,
  games,
  plays,
  playerStats,
  seasons,
  teamGameStats,
  teamStats,
} from '@endzone/database/schema/schema';
import { DrizzlePlayerRepository } from '@endzone/league/repositories/player/drizzlePlayerRepository';
import { BackgroundGameSimulationFacade } from '@endzone/league/services/backgroundGameSimulation/backgroundGameSimulationFacade';
import { elapsedSeconds } from '@endzone/league/services/backgroundGameSimulation/elapsedSeconds';
import { PlayExecutionService } from '@endzone/league/services/backgroundGameSimulation/playExecutionService';
import type { LiveGameStateView } from '@endzone/league/services/backgroundGameSimulation/types';
import type { WeekScoreboardGame } from '@endzone/league/services/backgroundGameSimulation/weekScoreboard';
import { finalizeGame } from '@endzone/league/services/gameFinalization/gameFinalization';
import { and, asc, count, eq, max, ne } from 'drizzle-orm';
import { describe, expect, it } from 'vitest';

import { advanceWeek } from '@/controllers/scheduleController/scheduleController';
import { requireDatabase } from '@/db/connection';
import { initTestDatabase } from '@/tests/testDatabase';

type Db = Awaited<ReturnType<typeof initTestDatabase>>;

function newFacade(db: Db): BackgroundGameSimulationFacade {
  return new BackgroundGameSimulationFacade(
    new PlayExecutionService(new DrizzlePlayerRepository(db)),
    db
  );
}

async function weekOne(db: Db) {
  const [season] = await db.select().from(seasons).where(eq(seasons.status, 'regular')).limit(1);
  const [live] = await db
    .select()
    .from(games)
    .where(and(eq(games.seasonId, season!.id), eq(games.week, 1)))
    .limit(1);
  return { seasonId: season!.id, gameId: live!.id };
}

function liveElapsed(state: LiveGameStateView): number {
  const [minutes, seconds] = state.timeRemaining.split(':').map(Number);
  return elapsedSeconds({ quarter: state.quarter, timeRemaining: minutes! * 60 + seconds! });
}

async function expectRevealedTo(db: Db, week: WeekScoreboardGame[], elapsed: number) {
  for (const line of week) {
    const decided = await db
      .select()
      .from(decidedPlays)
      .where(eq(decidedPlays.gameId, line.id))
      .orderBy(asc(decidedPlays.ordinal));
    const revealed = decided.filter((play) => play.revealed);
    expect(revealed.every((play) => play.elapsedStart < elapsed)).toBe(true);
    expect(
      decided.filter((play) => !play.revealed).every((play) => play.elapsedStart >= elapsed)
    ).toBe(true);
    const [saved] = await db.select({ n: count() }).from(plays).where(eq(plays.gameId, line.id));
    expect(saved!.n).toBe(revealed.length);
    const last = revealed.at(-1)!;
    expect(line).toMatchObject({
      homeScore: last.homeScore,
      awayScore: last.awayScore,
      quarter: last.quarter,
    });
  }
}

async function expectCountedOnce(db: Db, seasonId: string) {
  const weekGames = await db
    .select()
    .from(games)
    .where(and(eq(games.seasonId, seasonId), eq(games.week, 1)));
  expect(weekGames.every((game) => game.status === 'completed')).toBe(true);
  const records = await db.select().from(teamStats).where(eq(teamStats.seasonId, seasonId));
  const decisions = records.reduce(
    (sum, team) => sum + team.wins + team.losses + (team.ties ?? 0),
    0
  );
  expect(decisions).toBe(weekGames.length * 2);
  for (const game of weekGames) {
    const boxScore = await db.select().from(teamGameStats).where(eq(teamGameStats.gameId, game.id));
    expect(boxScore).toHaveLength(2);
  }
  const [played] = await db
    .select({ most: max(playerStats.gamesPlayed) })
    .from(playerStats)
    .where(eq(playerStats.seasonId, seasonId));
  expect(played!.most).toBe(1);
  const [hidden] = await db
    .select({ n: count() })
    .from(decidedPlays)
    .where(eq(decidedPlays.revealed, false));
  expect(hidden!.n).toBe(0);
}

describe("the week's other games", () => {
  it('follow the live clock, the same on every server', async () => {
    const db = await initTestDatabase();
    const { gameId } = await weekOne(db);
    await newFacade(db).executeLiveOpeningKickoff(gameId, 'home', 0);

    for (let snap = 1; snap <= 40; snap++) {
      const answer = await newFacade(db).executeLivePlay(gameId, 'auto', undefined, snap);

      expect(answer.week).toHaveLength(15);
      await expectRevealedTo(db, answer.week, liveElapsed(answer.gameState));
      expect((await newFacade(db).readLiveGame(gameId)).week).toEqual(answer.week);
    }
  }, 120_000);

  it('end with the live game and count once', async () => {
    const db = await initTestDatabase();
    const { seasonId, gameId } = await weekOne(db);
    await newFacade(db).executeLiveOpeningKickoff(gameId, 'home', 0);

    const { gameState } = await newFacade(db).finishLiveGame(gameId);

    expect(gameState.isCompleted).toBe(true);
    await expectCountedOnce(db, seasonId);
  }, 120_000);

  it('end when the week advances, counted once, and wait for a game in progress', async () => {
    const db = await initTestDatabase();
    const { seasonId, gameId } = await weekOne(db);
    const facade = newFacade(db);
    await facade.executeLiveOpeningKickoff(gameId, 'home', 0);
    for (let snap = 1; snap <= 5; snap++) await facade.executeLivePlay(gameId, 'auto');
    const others = () =>
      db
        .select()
        .from(games)
        .where(and(eq(games.seasonId, seasonId), eq(games.week, 1), ne(games.id, gameId)))
        .orderBy(asc(games.id));
    const midGame = await others();
    const advance = () =>
      advanceWeek(
        { body: { seasonId, week: 1 } } as unknown as Parameters<typeof advanceWeek>[0],
        { json: () => undefined } as unknown as Parameters<typeof advanceWeek>[1]
      );

    await expect(advance()).rejects.toMatchObject({ statusCode: 409 });
    expect(await others()).toEqual(midGame);

    await finalizeGame(gameId, undefined, requireDatabase());
    await advance();

    await expectCountedOnce(db, seasonId);
    const [season] = await db.select().from(seasons).where(eq(seasons.id, seasonId));
    expect(season!.currentWeek).toBe(2);
  }, 120_000);
});
