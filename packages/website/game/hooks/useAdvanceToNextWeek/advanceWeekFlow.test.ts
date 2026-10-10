import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

import { runAdvanceWeekFlow } from './advanceWeekFlow';

const API = 'http://localhost:3001/api';

function jsonResponse(body: unknown, status = 200): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
    text: async () => JSON.stringify(body),
  } as Response;
}

type Route = (url: string, init?: RequestInit) => Response | undefined;

function serve(route: Route) {
  const fetchMock = vi.fn((url: string, init?: RequestInit) => {
    const response = route(url, init);
    return Promise.resolve(response ?? jsonResponse({ success: true, data: {} }));
  });
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

const weekSeven = {
  success: true,
  data: {
    games: [
      { id: 'a', status: 'scheduled' },
      { id: 'b', status: 'completed' },
      { id: 'c', status: 'scheduled' },
      { id: 'd', status: 'in_progress' },
    ],
  },
};

function happyRoute(url: string): Response | undefined {
  if (url.endsWith('/games/a')) return jsonResponse({ success: true, data: { week: 7 } });
  if (url.endsWith('/schedule/week/7')) return jsonResponse(weekSeven);
  if (url.endsWith('/schedule/advance-week')) {
    return jsonResponse({ success: true, data: { previousWeek: 7, currentWeek: 8 } });
  }
  return undefined;
}

describe('runAdvanceWeekFlow', () => {
  beforeEach(() => {
    vi.spyOn(console, 'log').mockImplementation(() => {});
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('plays a whole week from its number and closes that week', async () => {
    const fetchMock = serve(happyRoute);
    const setMessage = vi.fn();

    const result = await runAdvanceWeekFlow({ start: { week: 7 }, setMessage });

    expect(fetchMock.mock.calls.map((call) => call[0])).toEqual([
      `${API}/schedule/week/7`,
      `${API}/schedule/game/a/simulate`,
      `${API}/schedule/game/c/simulate`,
      `${API}/schedule/week/7/accelerate-background-simulation`,
      `${API}/schedule/advance-week`,
    ]);
    expect(JSON.parse(String(fetchMock.mock.calls.at(-1)![1]!.body))).toEqual({ week: 7 });
    expect(setMessage.mock.calls.map((call) => call[0])).toEqual([
      'Getting week games...',
      'Simulating remaining games (1/2)...',
      'Simulating remaining games (2/2)...',
      'Finishing the other games...',
      'Advancing to next week...',
      'Advanced to Week 8!',
    ]);
    expect(result).toEqual({ ok: true, week: 8 });
  });

  it("reads a game's week first and skips that game", async () => {
    const fetchMock = serve(happyRoute);

    const result = await runAdvanceWeekFlow({ start: { gameId: 'a' }, setMessage: vi.fn() });

    const urls = fetchMock.mock.calls.map((call) => call[0]);
    expect(urls[0]).toBe(`${API}/games/a`);
    expect(urls).not.toContain(`${API}/schedule/game/a/simulate`);
    expect(urls).toContain(`${API}/schedule/game/c/simulate`);
    expect(result).toEqual({ ok: true, week: 8 });
  });

  it("reports the server's reason when advance-week refuses", async () => {
    serve((url) =>
      url.endsWith('/schedule/advance-week')
        ? jsonResponse(
            {
              success: false,
              error: {
                message: 'Cannot advance past week 7: 1 game(s) of that week are not completed.',
              },
            },
            409
          )
        : happyRoute(url)
    );
    const setMessage = vi.fn();

    const result = await runAdvanceWeekFlow({ start: { week: 7 }, setMessage });

    expect(result).toEqual({
      ok: false,
      message: 'Cannot advance past week 7: 1 game(s) of that week are not completed.',
    });
    expect(setMessage).toHaveBeenLastCalledWith('Error advancing week');
  });

  it('stops before advancing when the week cannot be read', async () => {
    const fetchMock = serve((url) =>
      url.endsWith('/schedule/week/7') ? jsonResponse({}, 500) : happyRoute(url)
    );

    const result = await runAdvanceWeekFlow({ start: { week: 7 }, setMessage: vi.fn() });

    expect(result.ok).toBe(false);
    expect(fetchMock.mock.calls.map((call) => call[0])).not.toContain(
      `${API}/schedule/advance-week`
    );
  });
});
