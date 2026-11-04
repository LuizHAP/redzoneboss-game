import { games, plays, seasons } from '@endzone/database/schema/schema';
import { RandomGenerator } from '@endzone/engine/randomGenerator';
import type { BackgroundGameSimulationFacade } from '@endzone/league/services/backgroundGameSimulation/backgroundGameSimulationFacade';
import type { Situation } from '@endzone/league/services/backgroundGameSimulation/liveGameStore/types';
import { seedOf } from '@endzone/league/services/backgroundGameSimulation/snapSeed/snapSeed';
import type { BackgroundGameWorker } from '@endzone/league/services/backgroundGameSimulation/types';
import { backgroundGameSimulation } from '@endzone/league/testing/backgroundGameSimulation';
import { editLiveSituation, useLiveRandom } from '@endzone/league/testing/liveGameTestHelpers';
import { initTestDatabase } from '@endzone/league/testing/testDatabase';
import { weekGameOf } from '@endzone/league/testing/weekGameTestHelpers';
import { and, eq } from 'drizzle-orm';
import { beforeAll, describe, expect, it, vi } from 'vitest';

let db: Awaited<ReturnType<typeof initTestDatabase>>;
let weekOne: string[];
let weekTwo: string[];
let facade: BackgroundGameSimulationFacade;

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

const rowsOf = (gameId: string) =>
  db
    .select({ quarter: plays.quarter, time: plays.time, play_type: plays.playType })
    .from(plays)
    .where(eq(plays.gameId, gameId))
    .orderBy(plays.sequence);

const likelyRolls = (id: string, change: number) => {
  const rng = new RandomGenerator(seedOf(id, change));
  vi.spyOn(rng, 'rollSuccess').mockImplementation((probability) => probability > 0.5);
  return rng;
};

// Reaching into the worker is the only way to put a game on a given play. Long shots fail and
// likely rolls succeed, so a 4th-and-10 at the 10 is a field goal, and it is good.
async function kickInBackgroundGame(gameId: string, state: Partial<BackgroundGameWorker>) {
  const game = await weekGameOf(facade, gameId);
  await game.play();
  const restoreRandom = useLiveRandom(facade, likelyRolls);
  try {
    Object.assign(game.worker, {
      possession: 'home',
      down: 4,
      distance: 10,
      yardLine: 90,
      ...state,
    });
    const before = (await rowsOf(gameId)).length;
    await game.play();
    return { worker: game.worker, rows: (await rowsOf(gameId)).slice(before) };
  } finally {
    restoreRandom();
  }
}

async function kickLiveFieldGoal(gameId: string, state: Partial<Situation>) {
  await facade.executeLivePlay(gameId, 'auto');
  const restoreRandom = useLiveRandom(facade, likelyRolls);
  try {
    await editLiveSituation(gameId, {
      possession: 'home',
      down: 4,
      distance: 10,
      yardLine: 90,
      ...state,
    });
    const before = (await rowsOf(gameId)).length;
    await facade.executeLivePlay(gameId, 'auto');
    return { rows: (await rowsOf(gameId)).slice(before) };
  } finally {
    restoreRandom();
  }
}

describe('the clock after a score in background and live games', () => {
  // The kickoff after a score was stored with the clock of the scoring play's snap.
  it('kicks off from the clock the field goal left', async () => {
    const { rows } = await kickInBackgroundGame(weekTwo[0]!, { quarter: 1, timeRemaining: 480 });

    expect(rows.map((row) => `${row.play_type} ${row.time}`)).toEqual([
      'field_goal 8:00',
      'kickoff 7:55',
    ]);
  });

  // A score as the half ran out was followed by a kickoff in the half that had ended.
  it('does not kick off again in the half a field goal ended', async () => {
    const { worker, rows } = await kickInBackgroundGame(weekTwo[1]!, {
      quarter: 2,
      timeRemaining: 3,
      secondHalfReceiver: 'away',
    });

    expect(rows.map((row) => `Q${row.quarter} ${row.play_type}`)).toEqual([
      'Q2 field_goal',
      'Q3 kickoff',
    ]);
    expect(worker.quarter).toBe(3);
  });

  it('kicks off from the clock the field goal left in a live game', async () => {
    const { rows } = await kickLiveFieldGoal(weekOne[0]!, { quarter: 1, timeRemaining: 480 });

    expect(rows.map((row) => `${row.play_type} ${row.time}`)).toEqual([
      'field_goal 8:00',
      'kickoff 7:55',
    ]);
  });
});
