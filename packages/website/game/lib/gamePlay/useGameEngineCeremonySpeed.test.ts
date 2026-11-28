import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  expectedWait,
  renderLiveGame,
} from '@game/__tests__/mocks/liveGameHarness/liveGameHarness';
import { snapCheckingServer } from '@game/__tests__/mocks/snapCheckingServer/snapCheckingServer';

vi.mock('@game/server/actions/games/kickoff', () => import('@game/__tests__/mocks/gameActions'));
vi.mock('@game/server/actions/games/playSnap', () => import('@game/__tests__/mocks/gameActions'));

describe.each([
  { wrapper: 'plain', strict: false },
  { wrapper: 'StrictMode', strict: true },
])('useGameEngine — a speed chosen before the kickoff ($wrapper)', ({ strict }) => {
  beforeEach(() => {
    vi.spyOn(console, 'log').mockImplementation(() => {});
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('asks for no play during the coin toss and starts the plays at the speed chosen', async () => {
    const server = snapCheckingServer();
    const game = renderLiveGame({ strict });
    await game.initialize();
    game.tossCoin();

    game.run((actions) => actions.setSimulationSpeed('detailed'));
    await game.advance(4_000);
    expect(server.playSnaps()).toEqual([]);

    await game.kickOff();
    const openingReplay = game.state().fieldHighlights;
    const startedAt = Date.now();
    game.run((actions) => actions.proceedToGamePlay());
    await game.waitUntil(() => game.shownPlays().length >= 1, 15_000);

    expect(server.requests.map(({ action, snap }) => ({ action, snap }))).toEqual([
      { action: 'kickoff', snap: 0 },
      { action: 'playSnap', snap: 1 },
      { action: 'playSnap', snap: 2 },
    ]);
    const waited = game.shownPlays()[0]!.at - startedAt;
    expect(waited).toBeGreaterThanOrEqual(expectedWait('detailed', openingReplay));
    expect(waited).toBeLessThanOrEqual(expectedWait('detailed', openingReplay) + 200);
    expect(server.refusals).toEqual([]);
  });

  it('asks for no play while the kickoff result shows, then one request per snap', async () => {
    const server = snapCheckingServer();
    const game = renderLiveGame({ strict });
    await game.initialize();
    game.tossCoin();
    await game.kickOff();

    game.run((actions) => actions.setSimulationSpeed('detailed'));
    await game.advance(6_000);
    expect(server.playSnaps()).toEqual([]);

    game.run((actions) => actions.proceedToGamePlay());
    await game.waitUntil(() => game.shownPlays().length >= 3, 30_000);

    expect(server.requests.map((request) => request.snap)).toEqual([0, 1, 2, 3, 4]);
    expect(server.refusals).toEqual([]);
  });
});
