/**
 * useAdvanceToNextWeek Tests
 */

import { renderHook, act } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

import { useAdvanceToNextWeek } from './useAdvanceToNextWeek';

const API = 'http://localhost:3001/api';

function jsonResponse(body: unknown, ok = true): Response {
  return {
    ok,
    status: ok ? 200 : 500,
    json: async () => body,
    text: async () => JSON.stringify(body),
  } as Response;
}

describe('useAdvanceToNextWeek', () => {
  let fetchMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    vi.clearAllMocks();
    fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    vi.spyOn(console, 'log').mockImplementation(() => {});
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  /** Happy path: the game's week → week games → simulate others → advance-week. */
  function mockHappyPath() {
    fetchMock
      .mockResolvedValueOnce(jsonResponse({ success: true, data: { id: 'game-1', week: 5 } }))
      .mockResolvedValueOnce(
        jsonResponse({
          success: true,
          data: {
            games: [
              { id: 'game-1', status: 'in_progress' }, // current game, excluded
              { id: 'game-2', status: 'scheduled' }, // simulated
              { id: 'game-3', status: 'completed' }, // already done, excluded
              { id: 'game-4', status: 'in_progress' }, // still playing in the background
            ],
          },
        })
      )
      .mockResolvedValueOnce(jsonResponse({ success: true })) // simulate game-2
      .mockResolvedValueOnce(jsonResponse({ success: true })) // accelerate background games
      .mockResolvedValueOnce(jsonResponse({ success: true, data: { currentWeek: 6 } })); // advance
  }

  async function advanceFromGame() {
    const { result } = renderHook(() => useAdvanceToNextWeek());
    await act(async () => {
      await result.current.advance({ gameId: 'game-1' });
    });
    return result;
  }

  it('hits the game, week games, simulate, and advance-week in order', async () => {
    mockHappyPath();

    await advanceFromGame();

    const urls = fetchMock.mock.calls.map((call) => call[0]);
    expect(urls).toEqual([
      `${API}/games/game-1`,
      `${API}/schedule/week/5`,
      `${API}/schedule/game/game-2/simulate`,
      `${API}/schedule/week/5/accelerate-background-simulation`,
      `${API}/schedule/advance-week`,
    ]);
  });

  // Quick-simulating a game the background simulation is still playing gives it two results.
  it('never simulates a game the background simulation is still playing', async () => {
    mockHappyPath();

    await advanceFromGame();

    const urls = fetchMock.mock.calls.map((call) => call[0]);
    expect(urls).not.toContain(`${API}/schedule/game/game-4/simulate`);
  });

  // advance-week refuses (409) while any game of the week is still being played.
  it('finishes the background games before advancing the week', async () => {
    mockHappyPath();

    await advanceFromGame();

    const urls = fetchMock.mock.calls.map((call) => call[0]);
    const accelerate = urls.indexOf(`${API}/schedule/week/5/accelerate-background-simulation`);
    expect(accelerate).toBeGreaterThan(-1);
    expect(accelerate).toBeLessThan(urls.indexOf(`${API}/schedule/advance-week`));
  });

  // Every game ended with a 500 "request entity too large": the flow posted all the game's
  // plays to save a result the server had already saved as the game was played.
  it('never posts the game the server already saved', async () => {
    mockHappyPath();

    await advanceFromGame();

    const urls = fetchMock.mock.calls.map((call) => String(call[0]));
    expect(urls.some((url) => url.includes('save-live-result'))).toBe(false);
  });

  it('surfaces progress and resets isAdvancing once the flow ends', async () => {
    mockHappyPath();
    const { result } = renderHook(() => useAdvanceToNextWeek());

    expect(result.current.isAdvancing).toBe(false);
    expect(result.current.advanceMessage).toBe('');

    let outcome: unknown;
    await act(async () => {
      outcome = await result.current.advance({ gameId: 'game-1' });
    });

    expect(outcome).toEqual({ ok: true, week: 6 });
    expect(result.current.isAdvancing).toBe(false);
    expect(result.current.advanceMessage).toBe('Advanced to Week 6!');
    expect(result.current.failure).toBeNull();
  });

  it('ignores a second advance while one runs', async () => {
    let releaseWeek: (response: Response) => void = () => {};
    fetchMock.mockImplementation((url: string) => {
      if (url.endsWith('/schedule/week/7')) {
        return new Promise<Response>((resolve) => {
          releaseWeek = resolve;
        });
      }
      return Promise.resolve(jsonResponse({ success: true, data: { currentWeek: 8 } }));
    });
    const { result } = renderHook(() => useAdvanceToNextWeek());

    let first: Promise<unknown> = Promise.resolve();
    let second: unknown;
    await act(async () => {
      first = result.current.advance({ week: 7 });
      second = await result.current.advance({ week: 7 });
    });
    expect(result.current.isAdvancing).toBe(true);
    await act(async () => {
      releaseWeek(jsonResponse({ success: true, data: { games: [] } }));
      await first;
    });

    expect(second).toBeNull();
    const weekRequests = fetchMock.mock.calls.filter((call) => String(call[0]).endsWith('/week/7'));
    expect(weekRequests).toHaveLength(1);
    expect(result.current.isAdvancing).toBe(false);
  });

  it('keeps the failure until the next attempt', async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse({}, false)); // the week cannot be read
    const { result } = renderHook(() => useAdvanceToNextWeek());

    await act(async () => {
      await result.current.advance({ week: 7 });
    });

    expect(result.current.failure).not.toBeNull();
    const urls = fetchMock.mock.calls.map((call) => call[0]);
    expect(urls).not.toContain(`${API}/schedule/advance-week`);

    fetchMock.mockImplementation((url: string) =>
      Promise.resolve(
        jsonResponse({
          success: true,
          data: url.endsWith('/week/7') ? { games: [] } : { currentWeek: 8 },
        })
      )
    );
    await act(async () => {
      await result.current.advance({ week: 7 });
    });

    expect(result.current.failure).toBeNull();
  });

  // Once every game of the week was over, the server's current week was already the next one:
  // the flow simulated that week's games, the user's next game among them, and advanced past it.
  it('finishes and advances the week of the game just played', async () => {
    fetchMock.mockImplementation((url: string) => {
      const respond = (data: unknown) => Promise.resolve(jsonResponse({ success: true, data }));
      if (url.endsWith('/schedule/season/current')) return respond({ season: { currentWeek: 2 } });
      if (url.endsWith('/games/game-1')) return respond({ id: 'game-1', week: 1 });
      if (url.endsWith('/schedule/week/1')) {
        return respond({ games: [{ id: 'game-1', status: 'completed' }] });
      }
      if (url.endsWith('/schedule/week/2')) {
        return respond({ games: [{ id: 'next-user-game', status: 'scheduled' }] });
      }
      if (url.endsWith('/schedule/advance-week')) return respond({ currentWeek: 2 });
      return respond({});
    });

    await advanceFromGame();

    const urls = fetchMock.mock.calls.map((call) => call[0]);
    expect(urls).not.toContain(`${API}/schedule/game/next-user-game/simulate`);
    expect(urls).toContain(`${API}/schedule/week/1/accelerate-background-simulation`);
    expect(urls).toContain(`${API}/schedule/advance-week`);
  });
});
