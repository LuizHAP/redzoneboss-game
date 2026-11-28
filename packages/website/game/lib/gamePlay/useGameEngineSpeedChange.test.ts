import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  expectedWait,
  renderLiveGame,
} from '@game/__tests__/mocks/liveGameHarness/liveGameHarness';
import type { LiveGameHarness, LiveSpeed } from '@game/__tests__/mocks/liveGameHarness/types';
import {
  snapCheckingServer,
  type SnapCheckingServer,
} from '@game/__tests__/mocks/snapCheckingServer/snapCheckingServer';

vi.mock('@game/server/actions/games/kickoff', () => import('@game/__tests__/mocks/gameActions'));
vi.mock('@game/server/actions/games/playSnap', () => import('@game/__tests__/mocks/gameActions'));

const other = (speed: LiveSpeed): LiveSpeed => (speed === 'fast' ? 'detailed' : 'fast');

function expectEachSnapOnceInOrder(server: SnapCheckingServer) {
  const snaps = server.requests.map((request) => request.snap);
  expect(snaps).toEqual(snaps.map((_, index) => index));
  expect(server.refusals).toEqual([]);
}

// A play's time is read at the end of the 25 ms step it appeared in, so a wait counted from a
// shown play can look up to one step short
function expectWaited(from: number, shownAt: number, wait: number) {
  expect(shownAt - from).toBeGreaterThanOrEqual(wait - 25);
  expect(shownAt - from).toBeLessThanOrEqual(wait + 200);
}

type Moment = 'answer held' | 'snap asked ahead' | 'highlight replay' | 'Replay' | 'score' | 'kick';

const scriptFor: Partial<Record<Moment, 'highlight' | 'score' | 'kick'>> = {
  'highlight replay': 'highlight',
  score: 'score',
  kick: 'kick',
};

// Gets the game to the moment, switches the speed and answers when the next play is due
async function switchAt(moment: Moment, game: LiveGameHarness, server: SnapCheckingServer) {
  const from = game.state().speed as LiveSpeed;
  const to = other(from);
  if (moment === 'answer held') {
    server.hold();
    await game.waitUntil(() => game.shownPlays().length >= 3, 15_000);
    const played = game.shownPlays().at(-1)!;
    await game.advance(expectedWait(from, played.highlights) + 100);
    expect(server.heldAnswers()).toBe(1);
    expect(game.shownAfter(played.at)).toEqual([]);
    game.run((actions) => actions.setSimulationSpeed(to));
    await game.advance(300);
    const releasedAt = Date.now();
    server.release();
    await game.waitUntil(() => game.shownAfter(played.at).length >= 1, 2_000);
    const released = game.shownAfter(played.at)[0]!;
    return { switchedAt: released.at, dueAt: releasedAt + expectedWait(to, released.highlights) };
  }
  if (moment === 'snap asked ahead') {
    // The snap after the next play is asked for as that play shows; its answer stays out
    server.hold();
    await game.waitUntil(() => game.shownPlays().length >= 3, 15_000);
    expect(server.heldAnswers()).toBe(1);
  }
  if (moment in scriptFor) await game.waitUntil(() => game.shownPlays().length >= 3, 15_000);
  const last = game.shownPlays().at(-1)!;
  let replayEndsAt = 0;
  if (moment === 'Replay') {
    replayEndsAt = Date.now() + 5_000;
    game.run((actions) => actions.holdForReplay(5_000));
  }
  if (moment !== 'snap asked ahead') await game.advance(100);
  const switchedAt = Date.now();
  game.run((actions) => actions.setSimulationSpeed(to));
  if (moment === 'snap asked ahead') {
    await game.advance(100);
    server.release();
  }
  return {
    switchedAt,
    dueAt: Math.max(replayEndsAt, last.at + expectedWait(to, last.highlights)),
  };
}

describe.each([
  { wrapper: 'plain', strict: false },
  { wrapper: 'StrictMode', strict: true },
])('useGameEngine — changing the speed mid-game ($wrapper)', ({ strict }) => {
  beforeEach(() => {
    vi.spyOn(console, 'log').mockImplementation(() => {});
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('waits the detailed delay after a switch from fast between two plays, never pausing', async () => {
    const server = snapCheckingServer();
    const game = renderLiveGame({ strict });
    await game.start({ speed: 'fast' });
    const last = game.shownPlays().at(-1)!;

    await game.advance(1_000);
    const switchedAt = Date.now();
    game.run((actions) => actions.setSimulationSpeed('detailed'));
    await game.waitUntil(() => game.shownAfter(switchedAt).length >= 1, 15_000);

    expectWaited(
      last.at,
      game.shownAfter(switchedAt)[0]!.at,
      expectedWait('detailed', last.highlights)
    );
    expect(game.pausedAt).toEqual([]);
    expectEachSnapOnceInOrder(server);
  });

  it('waits the fast delay after a switch from detailed between two plays', async () => {
    const server = snapCheckingServer();
    const game = renderLiveGame({ strict });
    await game.start({ speed: 'detailed' });
    const last = game.shownPlays().at(-1)!;

    await game.advance(1_000);
    const switchedAt = Date.now();
    game.run((actions) => actions.setSimulationSpeed('fast'));
    await game.waitUntil(() => game.shownAfter(switchedAt).length >= 1, 15_000);

    expectWaited(
      last.at,
      game.shownAfter(switchedAt)[0]!.at,
      expectedWait('fast', last.highlights)
    );
    expect(game.pausedAt).toEqual([]);
    expectEachSnapOnceInOrder(server);
  });

  it.each(
    (
      ['answer held', 'snap asked ahead', 'highlight replay', 'Replay', 'score', 'kick'] as const
    ).flatMap((moment) => (['fast', 'detailed'] as const).map((from) => ({ moment, from })))
  )('keeps playing after a switch from $from during the $moment', async ({ moment, from }) => {
    const play = scriptFor[moment];
    const server = snapCheckingServer(play ? { script: { 3: play } } : {});
    const game = renderLiveGame({ strict });
    await game.start({ speed: from });

    const { switchedAt, dueAt } = await switchAt(moment, game, server);
    await game.waitUntil(() => game.shownAfter(switchedAt).length >= 3, 30_000);

    expectWaited(dueAt, game.shownAfter(switchedAt)[0]!.at, 0);
    expect(game.pausedAt).toEqual([]);
    expectEachSnapOnceInOrder(server);
  });

  it('plays at the last of five quick switches', async () => {
    const server = snapCheckingServer();
    const game = renderLiveGame({ strict });
    await game.start({ speed: 'fast' });
    const last = game.shownPlays().at(-1)!;

    await game.advance(1_000);
    for (const speed of ['detailed', 'fast', 'detailed', 'fast'] as const) {
      game.run((actions) => actions.setSimulationSpeed(speed));
      await game.advance(75);
    }
    const lastSwitchAt = Date.now();
    game.run((actions) => actions.setSimulationSpeed('detailed'));
    await game.waitUntil(() => game.shownAfter(lastSwitchAt).length >= 2, 30_000);

    expect(game.state().speed).toBe('detailed');
    const [next, after] = game.shownAfter(lastSwitchAt);
    expectWaited(last.at, next!.at, expectedWait('detailed', last.highlights));
    expectWaited(next!.at, after!.at, expectedWait('detailed', next!.highlights));
    expectEachSnapOnceInOrder(server);
  });

  it('keeps the plays coming while the speed switches every 400 ms', async () => {
    const server = snapCheckingServer();
    const game = renderLiveGame({ strict });
    await game.start({ speed: 'fast' });
    const switchesFrom = Date.now();

    for (let switches = 0; switches < 25; switches += 1) {
      game.run((actions) => actions.setSimulationSpeed(switches % 2 === 0 ? 'detailed' : 'fast'));
      await game.advance(400);
    }

    expect(game.shownAfter(switchesFrom).length).toBeGreaterThanOrEqual(3);
    expect(game.pausedAt).toEqual([]);
    expectEachSnapOnceInOrder(server);
  });
});
