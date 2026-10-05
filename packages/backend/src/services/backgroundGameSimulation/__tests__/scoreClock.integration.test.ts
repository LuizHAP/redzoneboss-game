import { and, eq } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

import { backgroundGameSimulation } from '../backgroundGameSimulation';
import type { BackgroundGameSimulationFacade } from '../backgroundGameSimulationFacade';
import type { LiveGameService } from '../liveGameService';
import type { BackgroundGameWorker } from '../types';
import type { WorkerOrchestrationService } from '../workerOrchestrationService';

import { getSqlite } from '@/db/connection';
import { games, seasons } from '@/db/schema/schema';
import { initTestDatabase } from '@/tests/testDatabase';

interface PlayRow {
  quarter: number;
  time: string;
  play_type: string;
}

let weekOne: string[];
let facade: BackgroundGameSimulationFacade;

beforeAll(async () => {
  const db = await initTestDatabase();
  const seasonId = (
    await db.select().from(seasons).where(eq(seasons.status, 'regular')).limit(1)
  )[0]!.id;
  weekOne = (
    await db
      .select()
      .from(games)
      .where(and(eq(games.seasonId, seasonId), eq(games.week, 1)))
  ).map((game) => game.id);
  vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] });
  await backgroundGameSimulation.startWeekSimulation(1, seasonId, weekOne[0]!, 'slow');
  facade = (
    backgroundGameSimulation as unknown as { getInstance(): BackgroundGameSimulationFacade }
  ).getInstance();
});

afterAll(async () => {
  await backgroundGameSimulation.stopAll();
  vi.useRealTimers();
});

const rowsOf = (gameId: string) =>
  getSqlite()!
    .prepare('SELECT quarter, time, play_type FROM plays WHERE game_id = ? ORDER BY rowid')
    .all(gameId) as PlayRow[];

// Reaching into the worker is the only way to put a game on a given play. Long shots fail and
// likely rolls succeed, so a 4th-and-10 at the 10 is a field goal, and it is good.
async function kickFieldGoal(
  gameId: string,
  play: (gameId: string) => Promise<unknown>,
  workerOf: (gameId: string) => BackgroundGameWorker,
  state: Partial<BackgroundGameWorker>
) {
  await play(gameId);
  const worker = workerOf(gameId);
  vi.spyOn(worker.rng!, 'rollSuccess').mockImplementation((probability) => probability > 0.5);
  Object.assign(worker, { possession: 'home', down: 4, distance: 10, yardLine: 90, ...state });
  const before = rowsOf(gameId).length;
  await play(gameId);
  return { worker, rows: rowsOf(gameId).slice(before) };
}

const kickInBackgroundGame = (game: number, state: Partial<BackgroundGameWorker>) =>
  kickFieldGoal(
    weekOne[game]!,
    (gameId) => facade.executeBackgroundPlay(gameId),
    (gameId) =>
      (
        facade as unknown as { workerOrchestrationService: WorkerOrchestrationService }
      ).workerOrchestrationService.getWorker(gameId)!,
    state
  );

describe('the clock after a score in background and live games', () => {
  // The kickoff after a score was stored with the clock of the scoring play's snap.
  it('kicks off from the clock the field goal left', async () => {
    const { rows } = await kickInBackgroundGame(1, { quarter: 1, timeRemaining: 480 });

    expect(rows.map((row) => `${row.play_type} ${row.time}`)).toEqual([
      'field_goal 8:00',
      'kickoff 7:55',
    ]);
  });

  // A score as the half ran out was followed by a kickoff in the half that had ended.
  it('does not kick off again in the half a field goal ended', async () => {
    const { worker, rows } = await kickInBackgroundGame(2, {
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
    const { rows } = await kickFieldGoal(
      weekOne[0]!,
      (gameId) => facade.executeLivePlay(gameId, 'auto'),
      (gameId) =>
        (facade as unknown as { liveGameService: LiveGameService }).liveGameService.getState(
          gameId
        )!.worker,
      { quarter: 1, timeRemaining: 480 }
    );

    expect(rows.map((row) => `${row.play_type} ${row.time}`)).toEqual([
      'field_goal 8:00',
      'kickoff 7:55',
    ]);
  });
});
