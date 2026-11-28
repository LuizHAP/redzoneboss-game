import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { finishGame, served } from '@game/__tests__/mocks/gameActions';
import {
  expectedWait,
  renderLiveGame,
} from '@game/__tests__/mocks/liveGameHarness/liveGameHarness';
import { snapCheckingServer } from '@game/__tests__/mocks/snapCheckingServer/snapCheckingServer';

vi.mock('@game/server/actions/games/kickoff', () => import('@game/__tests__/mocks/gameActions'));
vi.mock('@game/server/actions/games/playSnap', () => import('@game/__tests__/mocks/gameActions'));
vi.mock(
  '@game/server/actions/games/readLiveState',
  () => import('@game/__tests__/mocks/gameActions')
);
vi.mock('@game/server/actions/games/finishGame', () => import('@game/__tests__/mocks/gameActions'));

const STALE_GAME_MESSAGE = 'This game moved on in another window. Reload the page to continue.';

function expectWaited(from: number, shownAt: number, wait: number) {
  expect(shownAt - from).toBeGreaterThanOrEqual(wait);
  expect(shownAt - from).toBeLessThanOrEqual(wait + 200);
}

describe.each([
  { wrapper: 'plain', strict: false },
  { wrapper: 'StrictMode', strict: true },
])('useGameEngine — continuing a paused game ($wrapper)', ({ strict }) => {
  beforeEach(() => {
    vi.spyOn(console, 'log').mockImplementation(() => {});
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('stays paused through a speed change, then PLAY goes on at the new speed', async () => {
    const server = snapCheckingServer();
    const game = renderLiveGame({ strict });
    await game.start({ speed: 'fast' });
    const last = game.shownPlays().at(-1)!;

    game.run((actions) => actions.pauseGame());
    const asked = server.requests.length;
    game.run((actions) => actions.setSimulationSpeed('detailed'));
    await game.advance(10_000);
    expect(server.requests).toHaveLength(asked);
    expect(game.state().isPaused).toBe(true);

    const resumedAt = Date.now();
    game.run((actions) => actions.resumeGame());
    await game.waitUntil(() => game.shownAfter(resumedAt).length >= 1, 15_000);

    expectWaited(
      resumedAt,
      game.shownAfter(resumedAt)[0]!.at,
      expectedWait('detailed', last.highlights)
    );
    expect(server.refusals).toEqual([]);
  });

  it('sends the failed snap again on Try again and goes on at the speed chosen meanwhile', async () => {
    const server = snapCheckingServer({ script: { 3: 'failure' } });
    const game = renderLiveGame({ strict });
    await game.start({ speed: 'fast' });
    await game.waitUntil(() => game.state().playError === 'Database is locked', 5_000);
    expect(game.state().isPaused).toBe(true);
    const last = game.shownPlays().at(-1)!;

    game.run((actions) => actions.setSimulationSpeed('detailed'));
    const retriedAt = Date.now();
    game.run((actions) => actions.resumeGame());
    await game.waitUntil(() => game.shownAfter(retriedAt).length >= 2, 20_000);

    const [retried, next] = game.shownAfter(retriedAt);
    expect(server.playSnaps().slice(0, 5)).toEqual([1, 2, 3, 3, 4]);
    expectWaited(retriedAt, retried!.at, expectedWait('detailed', last.highlights));
    expectWaited(retried!.at, next!.at, expectedWait('detailed', retried!.highlights));
    expect(server.refusals).toEqual([]);
  });

  it('plays the 4th-down call once after a speed change, then goes on at the new speed', async () => {
    const server = snapCheckingServer({ script: { 3: 'fourthDown' } });
    const game = renderLiveGame({ strict });
    await game.start({ speed: 'fast' });
    await game.waitUntil(() => game.state().tacticalPrompt !== null, 10_000);
    const fourthDown = game.shownPlays().at(-1)!;

    game.run((actions) => actions.setSimulationSpeed('detailed'));
    await game.advance(1_000);
    const decidedAt = Date.now();
    game.run((actions) => actions.submitDecision('field_goal'));
    await game.waitUntil(() => game.shownAfter(decidedAt).length >= 2, 20_000);

    const [kick, next] = game.shownAfter(decidedAt);
    expect(server.requests.filter((request) => request.tacticalDecision !== undefined)).toEqual([
      expect.objectContaining({ snap: 4, playType: 'field_goal', tacticalDecision: 'field_goal' }),
    ]);
    expectWaited(decidedAt, kick!.at, expectedWait('detailed', fourthDown.highlights));
    expectWaited(kick!.at, next!.at, expectedWait('detailed', kick!.highlights));
    expect(server.playSnaps().slice(0, 5)).toEqual([1, 2, 3, 4, 5]);
    expect(server.refusals).toEqual([]);
  });

  it('keeps a 4th-down decision on screen when PLAY is pressed, until the coach decides', async () => {
    const server = snapCheckingServer({ script: { 3: 'fourthDown' } });
    const game = renderLiveGame({ strict });
    await game.start({ speed: 'detailed' });
    await game.waitUntil(() => game.state().tacticalPrompt !== null, 15_000);
    const asked = server.requests.length;

    game.run((actions) => actions.resumeGame());
    expect(game.state()).toMatchObject({ isAwaitingDecision: true, isPaused: true });
    expect(game.state().tacticalPrompt).not.toBeNull();
    await game.advance(10_000);
    expect(server.requests).toHaveLength(asked);
    expect(game.state().tacticalPrompt).not.toBeNull();

    const decidedAt = Date.now();
    game.run((actions) => actions.submitDecision('field_goal'));
    await game.waitUntil(() => game.shownAfter(decidedAt).length >= 1, 15_000);
    expect(server.requests.at(asked)).toMatchObject({ snap: 4, tacticalDecision: 'field_goal' });
  });

  it('shows the game where the server has it after a refused snap, and PLAY goes on from there', async () => {
    const server = snapCheckingServer();
    const game = renderLiveGame({ strict });
    await game.start({ speed: 'fast' });

    server.moveOn(3);
    await game.waitUntil(() => game.state().isPaused, 10_000);
    expect(server.refusals).toEqual([4]);
    expect(game.state().playError).toBeNull();
    // The server's game after its snap 6: 15:00 less 20 seconds a snap
    expect(game.state().gameState?.clock.timeRemaining).toBe(760);

    const resumedAt = Date.now();
    game.run((actions) => actions.resumeGame());
    await game.waitUntil(() => game.shownAfter(resumedAt).length >= 2, 15_000);
    expect(server.playSnaps().slice(0, 6)).toEqual([1, 2, 3, 4, 7, 8]);
    expect(server.refusals).toEqual([4]);
  });

  it('goes on from the server on Try again after a refused snap whose read failed', async () => {
    const server = snapCheckingServer();
    const game = renderLiveGame({ strict });
    await game.start({ speed: 'fast' });

    server.moveOn(3);
    server.readFails(1);
    await game.waitUntil(() => game.state().playError !== null, 10_000);
    expect(game.state().playError).toBe(STALE_GAME_MESSAGE);

    const retriedAt = Date.now();
    game.run((actions) => actions.resumeGame());
    await game.advance(5_000);

    expect(server.refusals).toEqual([4]);
    expect(game.state()).toMatchObject({ isPaused: false, playError: null });
    expect(game.shownAfter(retriedAt).length).toBeGreaterThanOrEqual(1);
    expect(server.playSnaps().slice(0, 5)).toEqual([1, 2, 3, 4, 7]);
  });

  it('stays paused when the coach pauses while Try again reads the game', async () => {
    const server = snapCheckingServer();
    const game = renderLiveGame({ strict });
    await game.start({ speed: 'fast' });
    server.moveOn(3);
    server.readFails(1);
    await game.waitUntil(() => game.state().playError !== null, 10_000);

    server.hold();
    game.run((actions) => actions.resumeGame());
    await game.waitUntil(() => server.reads === 2, 5_000);
    game.run((actions) => actions.pauseGame());
    const asked = server.requests.length;
    server.release();
    await game.advance(5_000);

    expect(game.state().isPaused).toBe(true);
    expect(server.requests).toHaveLength(asked);
    const resumedAt = Date.now();
    game.run((actions) => actions.resumeGame());
    await game.waitUntil(() => game.shownAfter(resumedAt).length >= 1, 5_000);
    expect(server.playSnaps().slice(0, 5)).toEqual([1, 2, 3, 4, 7]);
    expect(server.refusals).toEqual([4]);
  });

  it('waits once between Try again after a failed read and the next play, at detailed', async () => {
    const server = snapCheckingServer();
    const game = renderLiveGame({ strict });
    await game.start({ speed: 'detailed' });
    server.moveOn(3);
    server.readFails(1);
    await game.waitUntil(() => game.state().playError !== null, 15_000);
    const last = game.shownPlays().at(-1)!;

    const retriedAt = Date.now();
    game.run((actions) => actions.resumeGame());
    await game.waitUntil(() => game.shownAfter(retriedAt).length >= 1, 20_000);

    expectWaited(
      retriedAt,
      game.shownAfter(retriedAt)[0]!.at,
      expectedWait('detailed', last.highlights)
    );
    expect(server.refusals).toEqual([4]);
  });

  it('keeps the reload message and sends nothing when Try again cannot read the game either', async () => {
    const server = snapCheckingServer();
    const game = renderLiveGame({ strict });
    await game.start({ speed: 'fast' });
    server.moveOn(3);
    server.readFails(2);
    await game.waitUntil(() => game.state().playError !== null, 10_000);
    const asked = server.requests.length;

    game.run((actions) => actions.resumeGame());
    await game.advance(5_000);

    expect(game.state()).toMatchObject({ isPaused: true, playError: STALE_GAME_MESSAGE });
    expect(server.requests).toHaveLength(asked);
    expect(server.reads).toBe(2);
  });

  it('starts a new game without reading the old one after a failed read', async () => {
    const server = snapCheckingServer();
    const game = renderLiveGame({ strict });
    await game.start({ speed: 'fast' });
    server.moveOn(3);
    server.readFails(1);
    await game.waitUntil(() => game.state().playError !== null, 10_000);

    const nextServer = snapCheckingServer();
    await game.start({ speed: 'fast', playsShown: game.shownPlays().length + 2 });

    expect(nextServer.reads).toBe(0);
    expect(nextServer.requests.map((request) => request.snap).slice(0, 3)).toEqual([0, 1, 2]);
    expect(nextServer.refusals).toEqual([]);
    expect(server.refusals).toEqual([4]);
  });

  it('lets Try again clear a banner shown over a 4th-down decision', async () => {
    snapCheckingServer({ script: { 3: 'fourthDown' } });
    finishGame
      .mockReset()
      .mockResolvedValue({ ok: false, error: 'failed', message: 'Could not finish the game' });
    const game = renderLiveGame({ strict });
    await game.start({ speed: 'fast' });
    await game.waitUntil(() => game.state().tacticalPrompt !== null, 10_000);
    game.run((actions) => void actions.simulateInstantly());
    await game.waitUntil(() => game.state().playError !== null, 2_000);

    game.run((actions) => actions.resumeGame());
    expect(game.state().playError).toBeNull();
    await game.advance(3_000);
    expect(game.state().tacticalPrompt).not.toBeNull();
  });

  async function showReloadBanner() {
    const server = snapCheckingServer();
    const game = renderLiveGame({ strict });
    await game.start({ speed: 'fast' });
    server.moveOn(3);
    server.readFails(1);
    await game.waitUntil(() => game.state().playError !== null, 10_000);
    return { server, game };
  }

  function expectPlayingFromTheServer(server: ReturnType<typeof snapCheckingServer>) {
    expect(server.reads).toBe(2);
    expect(server.refusals).toEqual([4]);
    const after = server.playSnaps().slice(4);
    expect(after.length).toBeGreaterThanOrEqual(2);
    expect(after).toEqual(after.map((_, index) => 7 + index));
  }

  it('reads once when the speed changes during the read, so a failing second read cannot pause the game', async () => {
    const { server, game } = await showReloadBanner();
    server.holdReads();
    game.run((actions) => actions.resumeGame());
    await game.advance(50);
    server.readFails(1);
    game.run((actions) => actions.setSimulationSpeed('detailed'));
    await game.advance(50);

    server.releaseRead();
    await game.advance(100);
    server.releaseRead();
    await game.advance(12_000);

    expect(game.state()).toMatchObject({ isPaused: false, playError: null });
    expectPlayingFromTheServer(server);
  });

  it('reads once when the coach pauses and resumes during the read, so a late answer cannot rewind the game', async () => {
    const { server, game } = await showReloadBanner();
    server.holdReads();
    game.run((actions) => actions.resumeGame());
    await game.advance(50);
    game.run((actions) => actions.pauseGame());
    game.run((actions) => actions.resumeGame());
    await game.advance(50);

    server.releaseRead();
    await game.advance(4_000);
    server.releaseRead();
    await game.advance(8_000);

    expect(game.state()).toMatchObject({ isPaused: false, playError: null });
    expectPlayingFromTheServer(server);
  });

  it('reads once when the speed changes twice during the read, so a late answer cannot rewind the game', async () => {
    const { server, game } = await showReloadBanner();
    server.holdReads();
    game.run((actions) => actions.resumeGame());
    await game.advance(50);
    game.run((actions) => actions.setSimulationSpeed('detailed'));
    game.run((actions) => actions.setSimulationSpeed('fast'));
    await game.advance(50);

    server.releaseRead();
    await game.advance(4_000);
    server.releaseRead();
    await game.advance(8_000);

    expect(game.state()).toMatchObject({ isPaused: false, playError: null });
    expectPlayingFromTheServer(server);
  });

  it('lets Sim to End wait for the read Try again started, so the game ends finished', async () => {
    const { server, game } = await showReloadBanner();
    finishGame.mockReset().mockResolvedValue(
      served({
        gameState: { homeScore: 10, awayScore: 3, quarter: 4, isCompleted: true },
        nextSnap: 99,
        boxScore: null,
      })
    );
    server.holdReads();
    game.run((actions) => actions.resumeGame());
    await game.advance(50);
    game.run((actions) => void actions.simulateInstantly());
    await game.advance(100);

    server.releaseRead();
    await game.advance(1_000);

    expect(game.state().gameState?.phase).toBe('game_over');
    expect(game.state().isPlaying).toBe(false);
  });

  it('ignores a read that answers after a new game started', async () => {
    const { server, game } = await showReloadBanner();
    server.holdReads();
    game.run((actions) => actions.resumeGame());
    await game.advance(50);

    const nextServer = snapCheckingServer();
    await game.start({ speed: 'fast', playsShown: game.shownPlays().length + 2 });
    server.releaseRead();
    await game.advance(6_000);

    expect(nextServer.refusals).toEqual([]);
    expect(game.state()).toMatchObject({ isPaused: false, playError: null });
    const snaps = nextServer.requests.map((request) => request.snap);
    expect(snaps).toEqual(snaps.map((_, index) => index));
  });
});
