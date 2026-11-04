import { games, plays, seasons } from '@endzone/database/schema/schema';
import { TOUCHBACK_PROBABILITY } from '@endzone/engine/kickoff/kickoff';
import { RandomGenerator } from '@endzone/engine/randomGenerator';
import type { BackgroundGameSimulationFacade } from '@endzone/league/services/backgroundGameSimulation/backgroundGameSimulationFacade';
import { seedOf } from '@endzone/league/services/backgroundGameSimulation/snapSeed/snapSeed';
import type {
  BackgroundGameWorker,
  LiveKickoff,
} from '@endzone/league/services/backgroundGameSimulation/types';
import { backgroundGameSimulation } from '@endzone/league/testing/backgroundGameSimulation';
import { useLiveRandom } from '@endzone/league/testing/liveGameTestHelpers';
import { getDatabase, initTestDatabase } from '@endzone/league/testing/testDatabase';
import { weekGameOf } from '@endzone/league/testing/weekGameTestHelpers';
import { RETURN_TOUCHDOWN } from '@endzone/shared/constants/nfl.constants';
import { and, eq } from 'drizzle-orm';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';

interface KickingFacade {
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
  facade = (
    backgroundGameSimulation as unknown as { getInstance(): BackgroundGameSimulationFacade }
  ).getInstance();
});

const restores: Array<() => void> = [];

afterEach(() => {
  restores.splice(0).forEach((restore) => restore());
});

// Reaching into the worker is the only way to put a background game on a given play.
async function backgroundGameAt(game: number, state: Partial<BackgroundGameWorker>) {
  const weekGame = await weekGameOf(facade, weekOne[game]!);
  await weekGame.play();
  const worker = weekGame.worker;
  Object.assign(worker, { quarter: 2, timeRemaining: 600, homeScore: 0, awayScore: 0, ...state });
  return { worker, play: weekGame.play, kicking: facade as unknown as KickingFacade };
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
    const { worker, play } = await backgroundGameAt(2, {
      possession: 'home',
      down: 4,
      distance: 25,
      yardLine: 20,
    });
    // The longest punt and return, and every roll that can succeed does: the return scores.
    restores.push(
      useLiveRandom(facade, (id, change) => {
        const rng = new RandomGenerator(seedOf(id, change));
        vi.spyOn(rng, 'nextInt').mockImplementation((_min, max) => max);
        vi.spyOn(rng, 'rollSuccess').mockImplementation((probability) => probability > 0);
        return rng;
      })
    );

    await play();

    expect(worker).toMatchObject({ homeScore: 0, awayScore: 7, lastScoringTeam: 'away' });
    expect(worker.possession).toBe('home');
    expect(await kickPlays(worker.gameId)).toMatchObject([
      { playType: 'punt', teamId: worker.homeTeamId, isScoring: true },
    ]);
  });
});
