import { createTestDatabase } from '@endzone/database/testing/testDatabase';
import type { Database } from '@endzone/database/types';
import { beforeAll, describe, expect, it } from 'vitest';

import { baseSeasonId } from './baseSeasonId';
import { buildDemoRosters } from './buildDemoRosters';
import { DemoGameFacade } from './demoGameFacade';
import { DEMO_MAX_SNAPS } from './demoGameLimits';
import { demoSituationSchema } from './demoSituationSchema';
import { initialDemoSituation } from './initialDemoSituation';
import type { DemoSnapInput } from './types';
import { rowCountsForTest } from '../../testing/rowCountsForTest';
import type { LiveRosters } from '../backgroundGameSimulation/liveGameStore/types';

const KC = { id: 'team-kc', name: 'Kansas City', city: 'Kansas City', abbreviation: 'KCY' };
const PHI = { id: 'team-phi', name: 'Philadelphia', city: 'Philadelphia', abbreviation: 'PHL' };

let db: Database;
let rosters: LiveRosters;
let facade: DemoGameFacade;

beforeAll(async () => {
  db = await createTestDatabase();
  rosters = JSON.parse(JSON.stringify(await buildDemoRosters(db, await baseSeasonId(db), KC, PHI)));
  facade = new DemoGameFacade(rosters);
}, 60_000);

const idOf = (n: number) => `demo-00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;

async function kickedOff(gameId: string) {
  const situation = initialDemoSituation(gameId);
  const answer = await facade.playOpeningKickoff({ gameId, situation, receivingTeam: 'home' });
  return { situation: answer.situation, snap: answer.nextSnap };
}

async function playQuarter(gameId: string) {
  let { situation, snap } = await kickedOff(gameId);
  let plays = 0;
  let last = await facade.playOneSnap({ gameId, situation, playType: 'auto', snap });
  while (!last.gameState.isCompleted && plays < DEMO_MAX_SNAPS) {
    plays++;
    ({ situation, nextSnap: snap } = last);
    last = await facade.playOneSnap({ gameId, situation, playType: 'auto', snap });
  }
  return { last, snaps: plays + 2 };
}

describe('DemoGameFacade', () => {
  it('plays a quarter that ends in quarter 1 at 0:00, within the cap', async () => {
    for (let n = 0; n < 20; n++) {
      const { last, snaps } = await playQuarter(idOf(n));

      expect(last.gameState).toMatchObject({
        isCompleted: true,
        quarter: 1,
        timeRemaining: '0:00',
      });
      expect(snaps).toBeLessThanOrEqual(DEMO_MAX_SNAPS);
    }
  }, 120_000);

  it('writes no row to any table while it plays a quarter', async () => {
    const before = await rowCountsForTest(db);

    await playQuarter(idOf(100));

    expect(await rowCountsForTest(db)).toEqual(before);
  }, 60_000);

  it('hands back a situation the demo schema accepts unchanged after every play', async () => {
    const gameId = idOf(101);
    let { situation, snap } = await kickedOff(gameId);
    for (let play = 0; play < 15; play++) {
      const answer = await facade.playOneSnap({ gameId, situation, playType: 'auto', snap });
      expect(demoSituationSchema.parse(answer.situation)).toEqual(answer.situation);
      ({ situation, nextSnap: snap } = answer);
    }
  }, 60_000);

  it('plays the same play for the same situation and snap, and another for another snap', async () => {
    const gameId = idOf(102);
    const { situation, snap } = await kickedOff(gameId);
    const input: DemoSnapInput = { gameId, situation, playType: 'auto', snap };

    const first = await facade.playOneSnap(input);
    expect(await facade.playOneSnap(input)).toEqual(first);

    const descriptions = new Set<string>();
    for (let other = 1; other <= 12; other++) {
      descriptions.add(
        (await facade.playOneSnap({ ...input, snap: snap + other })).play.description
      );
    }
    expect(descriptions.size).toBeGreaterThan(1);
  }, 60_000);

  it('refuses a second kickoff', async () => {
    const gameId = idOf(103);
    const { situation, snap } = await kickedOff(gameId);

    await expect(
      facade.playOpeningKickoff({ gameId, situation, receivingTeam: 'away', snap })
    ).rejects.toThrow('Game has already kicked off');
  });

  it('refuses a snap on a completed game', async () => {
    const gameId = idOf(104);
    const { last } = await playQuarter(gameId);

    await expect(
      facade.playOneSnap({
        gameId,
        situation: last.situation,
        playType: 'auto',
        snap: last.nextSnap,
      })
    ).rejects.toThrow('Game is already completed');
  }, 60_000);

  it('finishes the quarter from the kickoff with the score snap by snap gives', async () => {
    const gameId = idOf(105);
    const { last } = await playQuarter(gameId);
    const { situation, snap } = await kickedOff(gameId);

    const finished = await facade.finishQuarter({ gameId, situation, snap });

    expect(finished.finishedNow).toBe(true);
    expect(finished.boxScore).toBeNull();
    expect(finished.gameState.isCompleted).toBe(true);
    expect([finished.gameState.homeScore, finished.gameState.awayScore]).toEqual([
      last.gameState.homeScore,
      last.gameState.awayScore,
    ]);
  }, 60_000);

  it('answers a finished game as finished before, with nothing played', async () => {
    const gameId = idOf(106);
    const { last } = await playQuarter(gameId);

    const finished = await facade.finishQuarter({
      gameId,
      situation: last.situation,
      snap: last.nextSnap,
    });

    expect(finished.finishedNow).toBe(false);
    expect(finished.situation).toEqual(last.situation);
  }, 60_000);

  it('stops after the plays it is allowed, and otherwise at the demo cap', async () => {
    const gameId = idOf(107);
    const { situation, snap } = await kickedOff(gameId);

    const partial = await facade.finishQuarter({ gameId, situation, snap, maxPlays: 3 });
    const capped = await facade.finishQuarter({
      gameId,
      situation: { ...situation, playCount: DEMO_MAX_SNAPS - 2 },
      snap,
    });

    expect(partial.situation.playCount).toBe(situation.playCount + 3);
    expect(partial.nextSnap).toBe(snap + 3);
    expect(partial.gameState.isCompleted).toBe(false);
    expect(capped.situation.playCount).toBe(DEMO_MAX_SNAPS);
  }, 60_000);
});
