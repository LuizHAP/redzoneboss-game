import { games, plays, seasons } from '@endzone/database/schema/schema';
import { RandomGenerator } from '@endzone/engine/randomGenerator';
import type { BackgroundGameSimulationFacade } from '@endzone/league/services/backgroundGameSimulation/backgroundGameSimulationFacade';
import { chooseBackgroundPlay } from '@endzone/league/services/backgroundGameSimulation/chooseBackgroundPlay';
import type { Situation } from '@endzone/league/services/backgroundGameSimulation/liveGameStore/types';
import { backgroundGameSimulation } from '@endzone/league/testing/backgroundGameSimulation';
import {
  editLiveSituation,
  liveWorkerOf,
  recordLiveResolvePlay,
  useLiveRandom,
} from '@endzone/league/testing/liveGameTestHelpers';
import { initTestDatabase } from '@endzone/league/testing/testDatabase';
import { weekGameOf } from '@endzone/league/testing/weekGameTestHelpers';
import { and, desc, eq } from 'drizzle-orm';
import { afterEach, beforeAll, describe, expect, it } from 'vitest';

// Leading by a touchdown with 35 seconds to play: instant games kneel it out.
const LATE_LEAD: Partial<Situation> = {
  quarter: 4,
  timeRemaining: 35,
  possession: 'home',
  down: 1,
  distance: 10,
  yardLine: 40,
  homeScore: 17,
  awayScore: 10,
  awayTimeouts: 0,
};

const THIRD_AND_FIFTEEN: Partial<Situation> = {
  quarter: 2,
  timeRemaining: 600,
  possession: 'home',
  down: 3,
  distance: 15,
  yardLine: 30,
  homeScore: 0,
  awayScore: 0,
};

let db: Awaited<ReturnType<typeof initTestDatabase>>;
let weekOne: string[];
let weekTwo: string[];
let facade: BackgroundGameSimulationFacade;
const restores: Array<() => void> = [];

beforeAll(async () => {
  db = await initTestDatabase();
  const seasonId = (
    await db.select().from(seasons).where(eq(seasons.status, 'regular')).limit(1)
  )[0]!.id;
  const weekOf = async (week: number) =>
    (
      await db
        .select()
        .from(games)
        .where(and(eq(games.seasonId, seasonId), eq(games.week, week)))
    ).map((game) => game.id);
  weekOne = await weekOf(1);
  weekTwo = await weekOf(2);
  facade = (
    backgroundGameSimulation as unknown as { getInstance(): BackgroundGameSimulationFacade }
  ).getInstance();
});

afterEach(() => {
  restores.splice(0).forEach((restore) => restore());
});

describe('the play called in background and live games', () => {
  // The worker kept only the play type and drew the pass depth at random, whatever the down.
  it('is the play caller own call, depth included, in a background game', async () => {
    const game = await weekGameOf(facade, weekTwo[0]!);
    await game.play();
    Object.assign(game.worker, THIRD_AND_FIFTEEN);
    const expected = chooseBackgroundPlay({ ...game.worker, rng: new RandomGenerator(42) });
    restores.push(useLiveRandom(facade, () => new RandomGenerator(42)));
    const { resolvePlay, restore } = recordLiveResolvePlay(facade);
    restores.push(restore);

    await game.play();

    expect(resolvePlay.mock.calls[0]![0]).toEqual(expected);
  });

  // The live game flipped a coin between a run and a pass on every snap, 3rd-and-15 included.
  it('is called by the server when a live game asks for it', async () => {
    const gameId = weekOne[0]!;
    await facade.executeLivePlay(gameId, 'run');
    await editLiveSituation(gameId, THIRD_AND_FIFTEEN);
    const worker = await liveWorkerOf(facade, gameId);
    const expected = chooseBackgroundPlay({ ...worker, rng: new RandomGenerator(42) });
    restores.push(useLiveRandom(facade, () => new RandomGenerator(42)));
    const { resolvePlay, restore } = recordLiveResolvePlay(facade);
    restores.push(restore);

    await facade.executeLivePlay(gameId, 'auto');

    expect(resolvePlay.mock.calls[0]![0]).toEqual(expected);
  });

  // The server's play caller left out the kneel and the spike, so a team protecting a late lead
  // kept running plays that instant games never run, and could still score or turn it over.
  it('kneels out the clock with a late lead in a background game', async () => {
    const gameId = weekTwo[1]!;
    const game = await weekGameOf(facade, gameId);
    await game.play();
    Object.assign(game.worker, LATE_LEAD);

    await game.play();

    const [last] = await db
      .select({ play_type: plays.playType, yards_gained: plays.yardsGained })
      .from(plays)
      .where(eq(plays.gameId, gameId))
      .orderBy(desc(plays.sequence))
      .limit(1);
    expect(last).toEqual({ play_type: 'kneel', yards_gained: -1 });
    expect(game.worker.isCompleted).toBe(true);
  });

  it('kneels out the clock with a late lead in a live game', async () => {
    const gameId = weekOne[0]!;
    await facade.executeLivePlay(gameId, 'auto');
    await editLiveSituation(gameId, LATE_LEAD);

    const { play, gameState } = await facade.executeLivePlay(gameId, 'auto');

    expect(play.playType).toBe('kneel');
    expect(play.yardsGained).toBe(-1);
    expect(gameState.isCompleted).toBe(true);
  });
});
