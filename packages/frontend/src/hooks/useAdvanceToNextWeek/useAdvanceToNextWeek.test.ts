/**
 * useAdvanceToNextWeek Tests
 */

import type { SimulationEvent, TeamSimulationStats } from '@endzone/shared/types/simulation';
import { renderHook, act, waitFor } from '@testing-library/react';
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
  const goToDashboard = vi.fn();
  let fetchMock: ReturnType<typeof vi.fn>;

  const baseParams = {
    gameId: 'game-1',
    homeScore: 24,
    awayScore: 17,
    homeTeamStats: null as TeamSimulationStats | null,
    awayTeamStats: null as TeamSimulationStats | null,
    plays: [] as SimulationEvent[],
    goToDashboard,
  };

  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers({ shouldAdvanceTime: true });
    fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    vi.spyOn(console, 'log').mockImplementation(() => {});
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  /** Happy path: save → the game's week → week games → simulate others → advance-week. */
  function mockHappyPath() {
    fetchMock
      .mockResolvedValueOnce(jsonResponse({ success: true })) // save-live-result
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

  it('hits save-live-result, the game, week games, simulate, and advance-week in order', async () => {
    mockHappyPath();

    const { result } = renderHook(() => useAdvanceToNextWeek(baseParams));

    await act(async () => {
      await result.current.advance();
    });

    const urls = fetchMock.mock.calls.map((call) => call[0]);
    expect(urls).toEqual([
      `${API}/schedule/game/game-1/save-live-result`,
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

    const { result } = renderHook(() => useAdvanceToNextWeek(baseParams));

    await act(async () => {
      await result.current.advance();
    });

    const urls = fetchMock.mock.calls.map((call) => call[0]);
    expect(urls).not.toContain(`${API}/schedule/game/game-4/simulate`);
  });

  // advance-week refuses (409) while any game of the week is still being played.
  it('finishes the background games before advancing the week', async () => {
    mockHappyPath();

    const { result } = renderHook(() => useAdvanceToNextWeek(baseParams));

    await act(async () => {
      await result.current.advance();
    });

    const urls = fetchMock.mock.calls.map((call) => call[0]);
    const accelerate = urls.indexOf(`${API}/schedule/week/5/accelerate-background-simulation`);
    expect(accelerate).toBeGreaterThan(-1);
    expect(accelerate).toBeLessThan(urls.indexOf(`${API}/schedule/advance-week`));
  });

  it('posts the final score in the save-live-result payload', async () => {
    mockHappyPath();

    const { result } = renderHook(() => useAdvanceToNextWeek(baseParams));

    await act(async () => {
      await result.current.advance();
    });

    const saveInit = fetchMock.mock.calls[0]?.[1] as RequestInit;
    expect(saveInit.method).toBe('POST');
    expect(JSON.parse(saveInit.body as string)).toMatchObject({ homeScore: 24, awayScore: 17 });
  });

  it('flips isAdvancing and surfaces progress messages', async () => {
    mockHappyPath();

    const { result } = renderHook(() => useAdvanceToNextWeek(baseParams));

    expect(result.current.isAdvancing).toBe(false);
    expect(result.current.advanceMessage).toBe('');

    await act(async () => {
      await result.current.advance();
    });

    expect(result.current.isAdvancing).toBe(true);
    expect(result.current.advanceMessage).toBe('Advanced to Week 6!');
  });

  it('navigates to the dashboard after advancing', async () => {
    mockHappyPath();

    const { result } = renderHook(() => useAdvanceToNextWeek(baseParams));

    await act(async () => {
      await result.current.advance();
    });

    expect(goToDashboard).not.toHaveBeenCalled();

    await act(async () => {
      vi.advanceTimersByTime(1000);
    });

    expect(goToDashboard).toHaveBeenCalledTimes(1);
  });

  it('bails out to the dashboard when the game lookup fails', async () => {
    fetchMock
      .mockResolvedValueOnce(jsonResponse({ success: true })) // save-live-result
      .mockResolvedValueOnce(jsonResponse({}, false)); // the game's lookup fails

    const { result } = renderHook(() => useAdvanceToNextWeek(baseParams));

    await act(async () => {
      await result.current.advance();
    });

    await waitFor(() => expect(goToDashboard).toHaveBeenCalledTimes(1));
    // Should not have attempted to advance the week
    const urls = fetchMock.mock.calls.map((call) => call[0]);
    expect(urls).not.toContain(`${API}/schedule/advance-week`);
  });

  it('still advances when saving the game result throws', async () => {
    fetchMock
      .mockRejectedValueOnce(new Error('network down')) // save-live-result throws
      .mockResolvedValueOnce(jsonResponse({ success: true, data: { id: 'game-1', week: 2 } }))
      .mockResolvedValueOnce(jsonResponse({ success: true, data: { games: [] } }))
      .mockResolvedValueOnce(jsonResponse({ success: true })) // accelerate background games
      .mockResolvedValueOnce(jsonResponse({ success: true, data: { currentWeek: 3 } }));

    const { result } = renderHook(() => useAdvanceToNextWeek(baseParams));

    await act(async () => {
      await result.current.advance();
    });

    const urls = fetchMock.mock.calls.map((call) => call[0]);
    expect(urls).toContain(`${API}/schedule/advance-week`);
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

    const { result } = renderHook(() => useAdvanceToNextWeek(baseParams));

    await act(async () => {
      await result.current.advance();
    });

    const urls = fetchMock.mock.calls.map((call) => call[0]);
    expect(urls).not.toContain(`${API}/schedule/game/next-user-game/simulate`);
    expect(urls).toContain(`${API}/schedule/week/1/accelerate-background-simulation`);
    expect(urls).toContain(`${API}/schedule/advance-week`);
  });
});
