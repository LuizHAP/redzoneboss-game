import { beforeEach, describe, expect, it } from 'vitest';

import { demoFinish, demoKickoff, demoServer, demoSnap, startDemo } from './demoServer';

const step = (situation: unknown, over: object = {}) => ({ situation, ...over }) as never;

describe('the demo server double', () => {
  let server: ReturnType<typeof demoServer>;

  beforeEach(() => {
    server = demoServer({ endsAt: 3 });
  });

  async function started() {
    const answer = await startDemo();
    if (answer.ok !== true) throw new Error('refused');
    return answer.data;
  }

  it('starts a game with an id and the situation before the kickoff', async () => {
    const { gameId, situation } = await started();

    expect(gameId).toMatch(/^demo-/);
    expect(situation).toMatchObject({ playCount: 0, quarter: 1, isCompleted: false });
    expect(server.requests).toEqual([]);
  });

  it('keeps the situation it issued and refuses a step sent another', async () => {
    const { situation } = await started();

    const refused = await demoKickoff(step({ ...situation, homeScore: 9 }, { snap: 0 }));

    expect(refused).toMatchObject({ ok: false, error: 'invalid_input' });
  });

  it('answers each step in the actions shape and records every request in order', async () => {
    const { situation } = await started();
    const kicked = await demoKickoff(step(situation, { receivingTeam: 'home', snap: 0 }));
    const played = await demoSnap(
      step(kicked.data.situation, { playType: 'auto', snap: kicked.data.nextSnap })
    );

    expect(kicked.data).toMatchObject({ nextSnap: 1, replayed: false, week: [] });
    expect(played.data).toMatchObject({ nextSnap: 2, replayed: false });
    expect(played.data.situation).toMatchObject({ playCount: 2 });
    expect(server.requests.map((request) => request.action)).toEqual(['demoKickoff', 'demoSnap']);
  });

  it('completes the quarter in quarter 1 on the scripted play', async () => {
    const { situation } = await started();
    const kicked = await demoKickoff(step(situation, { receivingTeam: 'home', snap: 0 }));
    const first = await demoSnap(step(kicked.data.situation, { snap: 1 }));

    const last = await demoSnap(step(first.data.situation, { snap: 2 }));

    expect(first.data.gameState.isCompleted).toBe(false);
    expect(last.data.gameState).toMatchObject({
      isCompleted: true,
      quarter: 1,
      timeRemaining: '0:00',
    });
    expect(last.data.situation).toMatchObject({ isCompleted: true });
  });

  it('finishes the quarter in one step, with no box score', async () => {
    const { situation } = await started();

    const finished = await demoFinish(step(situation, { snap: 0 }));

    expect(finished.data).toMatchObject({ finishedNow: true, boxScore: null });
    expect(finished.data.gameState.isCompleted).toBe(true);
  });

  it('refuses the next request of a step when told to, once', async () => {
    const { situation } = await started();
    server.refuseNext('demoSnap', { ok: false, error: 'not_allowed', message: 'Limite' });
    const kicked = await demoKickoff(step(situation, { receivingTeam: 'home', snap: 0 }));

    const refused = await demoSnap(step(kicked.data.situation, { snap: 1 }));
    const retried = await demoSnap(step(kicked.data.situation, { snap: 1 }));

    expect(refused).toEqual({ ok: false, error: 'not_allowed', message: 'Limite' });
    expect(retried.ok).toBe(true);
  });

  it('refuses a start when told to', async () => {
    server.refuseNext('startDemo', { ok: false, error: 'not_allowed', message: 'Muitas demos' });

    expect(await startDemo()).toMatchObject({ ok: false, message: 'Muitas demos' });
  });
});
