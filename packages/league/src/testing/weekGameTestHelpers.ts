/**
 * Test helpers for the week's other games, which the player's kickoff decides in memory and each
 * snap reveals. A test can play one snap by snap, or play the whole week to its end at once.
 */
import { games, type Game } from '@endzone/database/schema/schema';
import { DrizzlePlayerRepository } from '@endzone/league/repositories/player/drizzlePlayerRepository';
import { BackgroundGameSimulationFacade } from '@endzone/league/services/backgroundGameSimulation/backgroundGameSimulationFacade';
import { decideWeekGames } from '@endzone/league/services/backgroundGameSimulation/decideWeekGames/decideWeekGames';
import { saveDecidedPlays } from '@endzone/league/services/backgroundGameSimulation/decideWeekGames/saveDecidedPlays';
import { PlayExecutionService } from '@endzone/league/services/backgroundGameSimulation/playExecutionService';
import { revealWeekGames } from '@endzone/league/services/backgroundGameSimulation/revealWeekGames/revealWeekGames';
import {
  createSnapSink,
  flushSnapSink,
} from '@endzone/league/services/backgroundGameSimulation/snapSink/snapSink';
import type { BackgroundGameWorker } from '@endzone/league/services/backgroundGameSimulation/types';
import { loadWeekRosters } from '@endzone/league/services/backgroundGameSimulation/weekRosters/weekRosters';
import { getDatabase } from '@endzone/league/testing/testDatabase';
import { asc, eq } from 'drizzle-orm';

function database() {
  const db = getDatabase();
  if (!db) throw new Error('Database not initialized');
  return db;
}

async function gameRow(gameId: string) {
  const [game] = await database().select().from(games).where(eq(games.id, gameId));
  if (game === undefined) throw new Error(`Game ${gameId} not found`);
  return game;
}

/**
 * A week game the server plays snap by snap, as its kickoff decides it. Each snap's writes reach
 * the database right away, so a test reads them back and may set the worker up between snaps.
 */
export async function weekGameOf(
  facade: BackgroundGameSimulationFacade,
  gameId: string
): Promise<{ worker: BackgroundGameWorker; play: () => Promise<void> }> {
  const player = facade.weekGamePlayer;
  const game = await gameRow(gameId);
  const worker = await player.prepare(game, await loadWeekRosters(database(), game.seasonId));
  let snap = 0;
  return {
    worker,
    play: async () => {
      const sink = createSnapSink(gameId);
      worker.sink = sink;
      try {
        await player.playSnap(worker, snap++);
      } finally {
        delete worker.sink;
      }
      await database().transaction((tx) => flushSnapSink(tx, sink));
    },
  };
}

/** Decides the week's other games, as the player's kickoff does, and reveals them to their end. */
export async function playWeekGamesToEnd(
  liveGameId: string,
  facade = new BackgroundGameSimulationFacade(
    new PlayExecutionService(new DrizzlePlayerRepository(database())),
    database()
  )
): Promise<void> {
  const live = await gameRow(liveGameId);
  const week = { seasonId: live.seasonId, week: live.week };
  const decided = await decideWeekGames(
    database(),
    { gameId: live.id, ...week },
    facade.weekGamePlayer
  );
  await database().transaction(async (tx) => {
    await saveDecidedPlays(tx, decided);
    await revealWeekGames(tx, week, Infinity);
  });
}

/**
 * The first game of each week, from week 1. A live game's kickoff decides the other games of its
 * week, so live games a test plays side by side come from different weeks.
 */
export async function oneGamePerWeek(seasonId: string, count: number): Promise<Game[]> {
  const season = await database()
    .select()
    .from(games)
    .where(eq(games.seasonId, seasonId))
    .orderBy(asc(games.week), asc(games.id));
  const firsts = new Map<number, Game>();
  for (const game of season) if (!firsts.has(game.week)) firsts.set(game.week, game);
  return [...firsts.values()].slice(0, count);
}
