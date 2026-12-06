import { games, seasons } from '@endzone/database/schema/schema';
import { generateOffensivePlayCall } from '@endzone/engine/playGenerator/playCalling/playCalling';
import { DrizzlePlayerRepository } from '@endzone/league/repositories/player/drizzlePlayerRepository';
import { BackgroundGameSimulationFacade } from '@endzone/league/services/backgroundGameSimulation/backgroundGameSimulationFacade';
import { PlayExecutionService } from '@endzone/league/services/backgroundGameSimulation/playExecutionService';
import { levelInForce } from '@endzone/league/services/teamAggressiveness/levelInForce';
import { editLiveSituation, liveWorkerOf } from '@endzone/league/testing/liveGameTestHelpers';
import { initTestDatabase } from '@endzone/league/testing/testDatabase';
import { weekGameOf } from '@endzone/league/testing/weekGameTestHelpers';
import { and, eq } from 'drizzle-orm';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@endzone/engine/playGenerator/playCalling/playCalling', async (importOriginal) => {
  const actual =
    await importOriginal<typeof import('@endzone/engine/playGenerator/playCalling/playCalling')>();
  return { ...actual, generateOffensivePlayCall: vi.fn(actual.generateOffensivePlayCall) };
});

type Db = Awaited<ReturnType<typeof initTestDatabase>>;

const callSpy = vi.mocked(generateOffensivePlayCall);
const CALIBRATION_ARGUMENT = 6;
const LEVEL_ARGUMENT = 7;
const SNAPS = 60;

let db: Db;
let liveGameId: string;
let otherGameId: string;

const facadeOn = (options?: { aggressiveness: 'off' }) =>
  new BackgroundGameSimulationFacade(
    new PlayExecutionService(new DrizzlePlayerRepository(db)),
    db,
    options
  );

beforeEach(async () => {
  db = await initTestDatabase();
  const [season] = await db.select().from(seasons).where(eq(seasons.status, 'regular')).limit(1);
  const week = await db
    .select({ id: games.id })
    .from(games)
    .where(and(eq(games.seasonId, season!.id), eq(games.week, 1)));
  liveGameId = week[0]!.id;
  otherGameId = week[1]!.id;
  callSpy.mockClear();
  vi.spyOn(console, 'log').mockImplementation(() => {});
});

describe('the level the server hands the play caller', () => {
  it('reaches every call of a live game, each team on its own level', async () => {
    const facade = facadeOn();
    await facade.executeLiveOpeningKickoff(liveGameId, 'home', 0);
    let called = 0;
    const offenses = new Set<string>();

    for (let snap = 0; snap < SNAPS; snap++) {
      const worker = await liveWorkerOf(facade, liveGameId);
      if (worker.isCompleted) break;
      const before = callSpy.mock.calls.length;
      await facade.executeLivePlay(liveGameId, 'auto');
      for (const call of callSpy.mock.calls.slice(before)) {
        expect(call[LEVEL_ARGUMENT]).toBe(levelInForce(worker, worker.possession));
        called++;
        offenses.add(worker.possession);
      }
    }

    expect(called).toBeGreaterThan(30);
    expect(offenses).toEqual(new Set(['home', 'away']));
  });

  it("passes the coach's fixed level on the player's snaps and never on the opponent's", async () => {
    const facade = facadeOn();
    await facade.executeLiveOpeningKickoff(liveGameId, 'home', 0);
    await editLiveSituation(liveGameId, (situation) => {
      situation.coachLevels = { home: 'aggressive' };
    });
    const ownLevels = new Set<unknown>();
    const opponentLevels = new Set<unknown>();

    for (let snap = 0; snap < SNAPS; snap++) {
      const worker = await liveWorkerOf(facade, liveGameId);
      if (worker.isCompleted) break;
      const before = callSpy.mock.calls.length;
      await facade.executeLivePlay(liveGameId, 'auto');
      for (const call of callSpy.mock.calls.slice(before)) {
        (worker.possession === 'home' ? ownLevels : opponentLevels).add(call[LEVEL_ARGUMENT]);
      }
    }

    expect([...ownLevels]).toEqual(['aggressive']);
    expect(opponentLevels.size).toBeGreaterThan(0);
    for (const level of opponentLevels)
      expect(['conservative', 'balanced', 'aggressive']).toContain(level);
  });

  it("reaches the week's background games", async () => {
    const week = await weekGameOf(facadeOn(), otherGameId);
    let called = 0;

    for (let snap = 0; snap < SNAPS; snap++) {
      if (week.worker.isCompleted) break;
      const expected = levelInForce(week.worker, week.worker.possession);
      const before = callSpy.mock.calls.length;
      await week.play();
      for (const call of callSpy.mock.calls.slice(before)) {
        expect(call[LEVEL_ARGUMENT]).toBe(expected);
        called++;
      }
    }

    expect(called).toBeGreaterThan(30);
  });

  it('passes no calibration to the play caller, as before the level', async () => {
    const facade = facadeOn();
    await facade.executeLiveOpeningKickoff(liveGameId, 'home', 0);
    for (let snap = 0; snap < 20; snap++) await facade.executeLivePlay(liveGameId, 'auto');

    expect(callSpy.mock.calls.length).toBeGreaterThan(10);
    for (const call of callSpy.mock.calls) expect(call[CALIBRATION_ARGUMENT]).toBeUndefined();
  });

  it("passes none with the facade's 'off' option", async () => {
    const facade = facadeOn({ aggressiveness: 'off' });
    await facade.executeLiveOpeningKickoff(liveGameId, 'home', 0);
    for (let snap = 0; snap < 20; snap++) await facade.executeLivePlay(liveGameId, 'auto');

    expect(callSpy.mock.calls.length).toBeGreaterThan(10);
    for (const call of callSpy.mock.calls) expect(call[LEVEL_ARGUMENT]).toBeUndefined();
  });
});
