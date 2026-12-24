import { DemoGameFacade } from '@endzone/league/services/demoGame/demoGameFacade';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { demoFinish } from './demoFinish';
import { demoKickoff } from './demoKickoff';
import { demoSnap } from './demoSnap';
import { startDemo } from './startDemo';
import type { ActionResult } from '../types';

import {
  DEMO_SNAPS_PER_ADDRESS,
  DEMO_STARTS_PER_ADDRESS,
  snapsLeft,
  takeSnaps,
} from '@game/server/demo/demoLimits';
import {
  DEMO_CAP,
  DEMO_CLOSED,
  DEMO_TOO_MANY,
  DEMO_TOO_MANY_SNAPS,
} from '@game/server/demo/demoMessages';
import { makeAdminForTest } from '@game/server/testing/adminForTest';
import { openServerTestDatabase } from '@game/server/testing/serverTestDatabase';
import { signUpForTest } from '@game/server/testing/signUpForTest';
import { closeDemoForTest } from '@game/server/testing/testDemoFlag';
import { requestAddressForTest } from '@game/server/testing/testRequestAddress';
import { signInForTest } from '@game/server/testing/testSession';

vi.mock(
  'next/headers',
  async () => (await import('@game/server/testing/testRequestAddress')).testNextHeadersModule
);

const LONG = 60_000;
const ADMIN = '00000000-0000-4000-8000-0000000000a2';

async function served<Data>(result: Promise<ActionResult<Data>>): Promise<Data> {
  const answer = await result;
  if (!answer.ok) throw new Error(`refused: ${JSON.stringify(answer)}`);
  return answer.data;
}

async function kickedOff() {
  const { gameId, situation } = await served(startDemo());
  const kicked = await served(demoKickoff({ gameId, situation, receivingTeam: 'home', snap: 0 }));
  return { gameId, situation: kicked.situation, snap: kicked.nextSnap };
}

describe("the demo's limits and gate", () => {
  beforeEach(async () => {
    await openServerTestDatabase();
    requestAddressForTest('198.51.100.40');
    vi.spyOn(console, 'log').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('refuses the 11th start of an address, runs nothing for it, and leaves other addresses alone', async () => {
    const engine = vi.spyOn(DemoGameFacade.prototype, 'playOpeningKickoff');
    for (let start = 0; start < DEMO_STARTS_PER_ADDRESS; start++) await served(startDemo());

    expect(await startDemo()).toEqual({ ok: false, error: 'not_allowed', message: DEMO_TOO_MANY });
    requestAddressForTest('198.51.100.41');
    expect((await startDemo()).ok).toBe(true);
    expect(engine).not.toHaveBeenCalled();
  });

  it('refuses a snap past the cap of a demo, from the situation or from the snap number', async () => {
    const engine = vi.spyOn(DemoGameFacade.prototype, 'playOneSnap');
    const { gameId, situation, snap } = await kickedOff();

    const byPlays = await demoSnap({
      gameId,
      situation: { ...situation, playCount: 120 },
      playType: 'auto',
      snap,
    });
    const bySnap = await demoSnap({ gameId, situation, playType: 'auto', snap: 120 });

    for (const answer of [byPlays, bySnap]) {
      expect(answer).toEqual({ ok: false, error: 'not_allowed', message: DEMO_CAP });
    }
    expect(engine).not.toHaveBeenCalled();
  });

  it('refuses a snap of an address whose snap budget is used, before any engine runs', async () => {
    const engine = vi.spyOn(DemoGameFacade.prototype, 'playOneSnap');
    const { gameId, situation, snap } = await kickedOff();
    takeSnaps('198.51.100.40', DEMO_SNAPS_PER_ADDRESS);

    expect(await demoSnap({ gameId, situation, playType: 'auto', snap })).toEqual({
      ok: false,
      error: 'not_allowed',
      message: DEMO_TOO_MANY_SNAPS,
    });
    expect(engine).not.toHaveBeenCalled();
  });

  it('charges the address one snap for each step it plays', async () => {
    const { gameId, situation, snap } = await kickedOff();
    expect(snapsLeft('198.51.100.40')).toBe(DEMO_SNAPS_PER_ADDRESS - 1);

    await served(demoSnap({ gameId, situation, playType: 'auto', snap }));

    expect(snapsLeft('198.51.100.40')).toBe(DEMO_SNAPS_PER_ADDRESS - 2);
  });

  it('does not share a snap budget between two addresses', async () => {
    takeSnaps('198.51.100.40', DEMO_SNAPS_PER_ADDRESS);
    requestAddressForTest('198.51.100.42');

    const { gameId, situation } = await served(startDemo());

    expect((await demoKickoff({ gameId, situation, receivingTeam: 'home', snap: 0 })).ok).toBe(
      true
    );
  });

  it(
    'finishes at the end of the quarter and charges the plays it played',
    async () => {
      const { gameId, situation, snap } = await kickedOff();
      const before = snapsLeft('198.51.100.40');

      const finished = await served(demoFinish({ gameId, situation, snap }));

      expect(finished.gameState.isCompleted).toBe(true);
      expect(before - snapsLeft('198.51.100.40')).toBe(finished.nextSnap - snap);
    },
    LONG
  );

  it(
    'stops a finish at the cap of the demo',
    async () => {
      const { gameId, situation, snap } = await kickedOff();

      const finished = await served(
        demoFinish({ gameId, situation: { ...situation, playCount: 118 }, snap })
      );

      expect(finished.situation.playCount).toBe(120);
      expect(finished.gameState.isCompleted).toBe(false);
    },
    LONG
  );

  it('stops a finish at the snaps the address has left', async () => {
    const { gameId, situation, snap } = await kickedOff();
    takeSnaps('198.51.100.40', DEMO_SNAPS_PER_ADDRESS - 1 - 3);

    const finished = await served(demoFinish({ gameId, situation, snap }));

    expect(finished.nextSnap).toBe(snap + 3);
    expect(snapsLeft('198.51.100.40')).toBe(0);
  });

  it('never plays more than the budget in total across parallel finishes from one address', async () => {
    const { gameId, situation, snap } = await kickedOff();
    const engine = vi.spyOn(DemoGameFacade.prototype, 'finishQuarter');
    takeSnaps('198.51.100.40', DEMO_SNAPS_PER_ADDRESS - 1 - 30);

    const answers = await Promise.all(
      Array.from({ length: 5 }, () => demoFinish({ gameId, situation, snap }))
    );

    const planned = engine.mock.calls.reduce((sum, [call]) => sum + (call.maxPlays ?? 0), 0);
    expect(planned).toBeLessThanOrEqual(30);
    const played = answers.reduce((sum, a) => sum + (a.ok ? a.data.nextSnap - snap : 0), 0);
    expect(played).toBeLessThanOrEqual(30);
    expect(snapsLeft('198.51.100.40')).toBe(30 - played);
  });

  it('answers game_closed for every step and runs nothing while the flag is off', async () => {
    const { gameId, situation, snap } = await kickedOff();
    const engine = [
      vi.spyOn(DemoGameFacade.prototype, 'playOpeningKickoff'),
      vi.spyOn(DemoGameFacade.prototype, 'playOneSnap'),
      vi.spyOn(DemoGameFacade.prototype, 'finishQuarter'),
    ];
    closeDemoForTest();

    const answers = [
      await startDemo(),
      await demoKickoff({ gameId, situation, receivingTeam: 'home', snap: 0 }),
      await demoSnap({ gameId, situation, playType: 'auto', snap }),
      await demoFinish({ gameId, situation, snap }),
    ];

    for (const answer of answers) {
      expect(answer).toEqual({ ok: false, error: 'game_closed', message: DEMO_CLOSED });
    }
    for (const spy of engine) expect(spy).not.toHaveBeenCalled();
  });

  it('lets an admin through while the flag is off', async () => {
    const db = await openServerTestDatabase();
    await signUpForTest(db, ADMIN);
    await makeAdminForTest(db, ADMIN);
    closeDemoForTest();
    signInForTest(ADMIN);

    expect((await startDemo()).ok).toBe(true);
  });
});
