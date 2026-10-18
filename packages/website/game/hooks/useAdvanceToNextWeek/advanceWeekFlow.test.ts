import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

import { runAdvanceWeekFlow } from './advanceWeekFlow';

const API = 'http://localhost:3001/api';

const simulateGame = vi.fn();
const advanceWeek = vi.fn();
vi.mock('@game/server/actions/games/simulateGame', () => ({
  simulateGame: (input: unknown) => simulateGame(input),
}));
vi.mock('@game/server/actions/season/advanceWeek', () => ({
  advanceWeek: (input: unknown) => advanceWeek(input),
}));

function jsonResponse(body: unknown, status = 200): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
    text: async () => JSON.stringify(body),
  } as Response;
}

const WEEK_SEVEN_GAMES = [
  { id: 'a', status: 'scheduled' },
  { id: 'b', status: 'completed' },
  { id: 'c', status: 'scheduled' },
  { id: 'd', status: 'in_progress' },
];

function serveLiveGameReads(weekStatus = 200) {
  const fetchMock = vi.fn((url: string) => {
    if (url.endsWith('/games/a')) return Promise.resolve(jsonResponse({ data: { week: 7 } }));
    if (url.endsWith('/schedule/week/7')) {
      return Promise.resolve(
        jsonResponse({ success: true, data: { games: WEEK_SEVEN_GAMES } }, weekStatus)
      );
    }
    return Promise.resolve(jsonResponse({}, 404));
  });
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

describe('runAdvanceWeekFlow', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(console, 'log').mockImplementation(() => {});
    vi.spyOn(console, 'error').mockImplementation(() => {});
    simulateGame.mockResolvedValue({ ok: true, data: { homeScore: 21, awayScore: 17 } });
    advanceWeek.mockResolvedValue({ ok: true, data: { currentWeek: 8 } });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("plays the rest of HQ's week through the actions and closes that week, reading nothing", async () => {
    const fetchMock = serveLiveGameReads();
    const setMessage = vi.fn();

    const result = await runAdvanceWeekFlow({
      start: { week: 7, games: WEEK_SEVEN_GAMES },
      setMessage,
    });

    expect(fetchMock).not.toHaveBeenCalled();
    expect(simulateGame.mock.calls).toEqual([[{ gameId: 'a' }], [{ gameId: 'c' }]]);
    expect(advanceWeek).toHaveBeenCalledWith({ week: 7 });
    expect(setMessage.mock.calls.map((call) => call[0])).toEqual([
      'Simulating remaining games (1/2)...',
      'Simulating remaining games (2/2)...',
      'Advancing to next week...',
      'Advanced to Week 8!',
    ]);
    expect(result).toEqual({ ok: true, week: 8 });
  });

  it("reads a live game's week from the Express and skips that game", async () => {
    const fetchMock = serveLiveGameReads();

    const result = await runAdvanceWeekFlow({ start: { gameId: 'a' }, setMessage: vi.fn() });

    expect(fetchMock.mock.calls.map((call) => call[0])).toEqual([
      `${API}/games/a`,
      `${API}/schedule/week/7`,
    ]);
    expect(simulateGame.mock.calls).toEqual([[{ gameId: 'c' }]]);
    expect(result).toEqual({ ok: true, week: 8 });
  });

  it("reports the server's reason when the advance is refused", async () => {
    advanceWeek.mockResolvedValue({
      ok: false,
      error: 'not_allowed',
      message: 'Cannot advance past week 7: 1 game(s) of that week are not completed.',
    });
    const setMessage = vi.fn();

    const result = await runAdvanceWeekFlow({
      start: { week: 7, games: WEEK_SEVEN_GAMES },
      setMessage,
    });

    expect(result).toEqual({
      ok: false,
      message: 'Cannot advance past week 7: 1 game(s) of that week are not completed.',
    });
    expect(setMessage).toHaveBeenLastCalledWith('Error advancing week');
  });

  it("stops before advancing when a live game's week cannot be read", async () => {
    serveLiveGameReads(500);

    const result = await runAdvanceWeekFlow({ start: { gameId: 'a' }, setMessage: vi.fn() });

    expect(result).toEqual({ ok: false, message: 'Could not load the games of the week.' });
    expect(advanceWeek).not.toHaveBeenCalled();
  });

  it('goes on to the advance when one game fails to simulate', async () => {
    simulateGame.mockResolvedValueOnce({ ok: false, error: 'failed' });

    const result = await runAdvanceWeekFlow({
      start: { week: 7, games: WEEK_SEVEN_GAMES },
      setMessage: vi.fn(),
    });

    expect(simulateGame).toHaveBeenCalledTimes(2);
    expect(result).toEqual({ ok: true, week: 8 });
  });
});
