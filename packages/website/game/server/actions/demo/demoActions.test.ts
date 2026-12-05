import { QueryCounter } from '@endzone/database/testing/queryCounter';
import type { Database } from '@endzone/database/types';
import { rowCountsForTest } from '@endzone/league/testing/rowCountsForTest';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { demoFinish } from './demoFinish';
import { demoKickoff } from './demoKickoff';
import { demoSnap } from './demoSnap';
import { startDemo } from './startDemo';
import type { ActionResult } from '../types';

import { openServerTestDatabase } from '@game/server/testing/serverTestDatabase';
import { requestAddressForTest } from '@game/server/testing/testRequestAddress';

vi.mock(
  'next/headers',
  async () => (await import('@game/server/testing/testRequestAddress')).testNextHeadersModule
);

const LONG = 60_000;

async function served<Data>(result: Promise<ActionResult<Data>>): Promise<Data> {
  const answer = await result;
  if (!answer.ok) throw new Error(`refused: ${JSON.stringify(answer)}`);
  return answer.data;
}

async function started() {
  const { gameId, situation } = await served(startDemo());
  const kicked = await served(demoKickoff({ gameId, situation, receivingTeam: 'home', snap: 0 }));
  return { gameId, situation: kicked.situation, snap: kicked.nextSnap };
}

async function playQuarter(gameId: string, from: { situation: object; snap: number }) {
  let { situation, snap } = from;
  for (let play = 0; play < 120; play++) {
    const answer = await served(
      demoSnap({ gameId, situation: situation as never, playType: 'auto', snap })
    );
    if (answer.gameState.isCompleted) return answer;
    ({ situation, nextSnap: snap } = answer);
  }
  throw new Error('The quarter never ended');
}

describe("the demo's actions", () => {
  let db: Database;
  let counter: QueryCounter;

  beforeEach(async () => {
    counter = new QueryCounter();
    db = await openServerTestDatabase({ logger: counter });
    requestAddressForTest('198.51.100.20');
    vi.spyOn(console, 'log').mockImplementation(() => {});
  });

  it(
    'play a whole quarter that ends in quarter 1, writing no row and running no statement',
    async () => {
      const before = await rowCountsForTest(db);
      counter.reset();

      const { gameId, ...from } = await started();
      const last = await playQuarter(gameId, from);

      expect(last.gameState).toMatchObject({
        isCompleted: true,
        quarter: 1,
        timeRemaining: '0:00',
      });
      expect(counter.count()).toBe(0);
      expect(await rowCountsForTest(db)).toEqual(before);
    },
    LONG
  );

  it(
    'answer a 4th down punted with a punt and one gone for with a scrimmage play',
    async () => {
      const { gameId, situation, snap } = await started();
      const fourth = {
        ...situation,
        possession: 'home' as const,
        down: 4,
        distance: 8,
        yardLine: 35,
      };

      const punted = await served(
        demoSnap({
          gameId,
          situation: fourth,
          playType: 'punt',
          tacticalDecision: 'punt',
          snap,
        })
      );
      const wentFor = await served(
        demoSnap({
          gameId,
          situation: fourth,
          playType: 'auto',
          tacticalDecision: 'go_for_it',
          snap,
        })
      );

      expect(punted.play.playType).toBe('punt');
      expect(['run', 'pass']).toContain(wentFor.play.playType);
    },
    LONG
  );

  it(
    'finish the quarter from the kickoff with the score snap by snap gives, in one step',
    async () => {
      const { gameId, ...from } = await started();
      const last = await playQuarter(gameId, from);

      const finished = await served(
        demoFinish({ gameId, situation: from.situation, snap: from.snap })
      );

      expect(finished).toMatchObject({ finishedNow: true, boxScore: null });
      expect(finished.gameState).toMatchObject({ isCompleted: true, quarter: 1 });
      expect([finished.gameState.homeScore, finished.gameState.awayScore]).toEqual([
        last.gameState.homeScore,
        last.gameState.awayScore,
      ]);
    },
    LONG
  );

  it('answer the same step twice with the same play', async () => {
    const { gameId, situation, snap } = await started();
    const step = () => demoSnap({ gameId, situation, playType: 'auto', snap });

    expect(await served(step())).toEqual(await served(step()));
  });

  it('refuse a situation in quarter 2 without running the engine', async () => {
    const { gameId, situation, snap } = await started();

    expect(
      await demoSnap({
        gameId,
        situation: { ...situation, quarter: 2 } as never,
        playType: 'auto',
        snap,
      })
    ).toMatchObject({
      ok: false,
      error: 'invalid_input',
    });
  });

  it('answer a completed situation with game_over', async () => {
    const { gameId, ...from } = await started();
    const last = await playQuarter(gameId, from);

    expect(
      await demoSnap({ gameId, situation: last.situation, playType: 'auto', snap: last.nextSnap })
    ).toMatchObject({ ok: false, error: 'game_over' });
  });

  it('refuse a second kickoff as not allowed', async () => {
    const { gameId, situation, snap } = await started();

    expect(await demoKickoff({ gameId, situation, receivingTeam: 'home', snap })).toMatchObject({
      ok: false,
      error: 'not_allowed',
    });
  });

  it('refuse a run call, which the live screen never sends', async () => {
    const { gameId, situation, snap } = await started();

    expect(await demoSnap({ gameId, situation, playType: 'run' as never, snap })).toMatchObject({
      ok: false,
      error: 'invalid_input',
    });
  });
});
