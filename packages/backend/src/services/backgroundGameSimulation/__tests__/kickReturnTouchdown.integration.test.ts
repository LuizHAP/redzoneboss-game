import { RETURN_TOUCHDOWN } from '@endzone/shared/constants/nfl.constants';
import { and, eq } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

import { backgroundGameSimulation } from '../backgroundGameSimulation';
import type { BackgroundGameSimulationFacade } from '../backgroundGameSimulationFacade';
import type { BackgroundGameWorker, LiveKickoff } from '../types';
import type { WorkerOrchestrationService } from '../workerOrchestrationService';

import { getDatabase } from '@/db/connection';
import { games, plays, seasons } from '@/db/schema/schema';
import { TOUCHBACK_PROBABILITY } from '@/simulation/kickoff/kickoff';
import { initTestDatabase } from '@/tests/testDatabase';

interface KickingFacade {
  executeBackgroundPlay(gameId: string): Promise<void>;
  applyKickoff(
    db: NonNullable<ReturnType<typeof getDatabase>>,
    worker: BackgroundGameWorker,
    kickingTeam: 'home' | 'away',
    receivingTeam: 'home' | 'away',
    opts: { time: string }
  ): Promise<LiveKickoff>;
}

let db: Awaited<ReturnType<typeof initTestDatabase>>;
let weekOne: string[];
let facade: BackgroundGameSimulationFacade;

beforeAll(async () => {
  db = await initTestDatabase();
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

// Reaching into the worker is the only way to put a background game on a given play.
async function backgroundGameAt(game: number, state: Partial<BackgroundGameWorker>) {
  const orchestration = (
    facade as unknown as { workerOrchestrationService: WorkerOrchestrationService }
  ).workerOrchestrationService;
  const gameId = weekOne[game]!;
  await facade.executeBackgroundPlay(gameId);
  const worker = orchestration.getWorker(gameId)!;
  Object.assign(worker, { quarter: 2, timeRemaining: 600, homeScore: 0, awayScore: 0, ...state });
  return { worker, kicking: facade as unknown as KickingFacade };
}

async function kickPlays(gameId: string) {
  return (await getDatabase()!.select().from(plays).where(eq(plays.gameId, gameId))).filter(
    (play) => play.result === 'return_touchdown'
  );
}

// The receiving team never scored on a kick, and the box score had nowhere to count it.
describe('a kick returned for a touchdown in a background game', () => {
  it('scores a returned kickoff for the receiving team, which converts and kicks off', async () => {
    const { worker, kicking } = await backgroundGameAt(1, {});
    let kickoffTouchdowns = 0;
    // The first returned kickoff goes the distance; every other roll that can succeed does.
    vi.spyOn(worker.rng!, 'rollSuccess').mockImplementation((probability) => {
      if (probability === RETURN_TOUCHDOWN.KICKOFF) return kickoffTouchdowns++ === 0;
      return probability !== TOUCHBACK_PROBABILITY && probability > 0;
    });

    const kickoff = await kicking.applyKickoff(db, worker, 'home', 'away', { time: '10:00' });

    // The live game's opening kickoff run back for a score showed as a plain return.
    expect(kickoff.highlight?.label).toBe('KICK RETURN TD');
    expect(worker.lastHighlight).toMatchObject({ label: 'KICK RETURN TD', team: 'away' });
    expect(worker).toMatchObject({ homeScore: 0, awayScore: 7, lastScoringTeam: 'away' });
    expect(worker.possession).toBe('home');
    expect(await kickPlays(worker.gameId)).toMatchObject([
      { playType: 'kickoff', teamId: worker.homeTeamId, isScoring: true },
    ]);
  });

  it('scores a returned punt for the receiving team, which converts and kicks off', async () => {
    const { worker, kicking } = await backgroundGameAt(2, {
      possession: 'home',
      down: 4,
      distance: 25,
      yardLine: 20,
    });
    // The longest punt and return, and every roll that can succeed does: the return scores.
    vi.spyOn(worker.rng!, 'nextInt').mockImplementation((_min, max) => max);
    vi.spyOn(worker.rng!, 'rollSuccess').mockImplementation((probability) => probability > 0);

    await kicking.executeBackgroundPlay(worker.gameId);

    expect(worker).toMatchObject({ homeScore: 0, awayScore: 7, lastScoringTeam: 'away' });
    expect(worker.possession).toBe('home');
    expect(await kickPlays(worker.gameId)).toMatchObject([
      { playType: 'punt', teamId: worker.homeTeamId, isScoring: true },
    ]);
  });
});
