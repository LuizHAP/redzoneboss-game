/**
 * Behavioral tests for the extracted `engineActions` load flow.
 *
 * REQ-009 (04-04 Task 2): initializeGame's network/load flow was extracted
 * verbatim into `loadGameInitialization` — same endpoints, same order, same
 * "reset an in-progress game" and "swallow errors" behavior as the monolith.
 * These tests pin that contract directly against the extracted function.
 */

import type { TeamSimulationStats } from '@endzone/shared/types/simulation';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

import { buildInitialTeamStats, loadGameInitialization } from './engineActions';

const API = 'http://localhost:3001/api';

function jsonResponse(body: unknown, ok = true): Response {
  return {
    ok,
    status: ok ? 200 : 500,
    json: async () => body,
  } as Response;
}

describe('buildInitialTeamStats', () => {
  it('returns a fully zeroed stats object stamped with the given team/game ids', () => {
    const stats: TeamSimulationStats = buildInitialTeamStats('team-9', 'game-9');

    expect(stats.teamId).toBe('team-9');
    expect(stats.gameId).toBe('game-9');
    expect(stats.totalPlays).toBe(0);
    expect(stats.totalYards).toBe(0);
    expect(stats.passingTouchdowns).toBe(0);
    expect(stats.possessions).toBe(0);
  });
});

describe('loadGameInitialization', () => {
  let fetchMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    vi.spyOn(console, 'log').mockImplementation(() => {});
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('loads the current week and builds background games for every other game in that week', async () => {
    fetchMock
      .mockResolvedValueOnce(jsonResponse({ success: true, data: { season: { currentWeek: 4 } } })) // season/current
      .mockResolvedValueOnce(jsonResponse({ success: true, data: { status: 'scheduled' } })) // games/:id
      .mockResolvedValueOnce(
        jsonResponse({
          success: true,
          data: {
            games: [
              { id: 'user-game', homeTeamId: 'h0', awayTeamId: 'a0', status: 'in_progress' },
              {
                id: 'other-game',
                homeTeamId: 'team-3',
                awayTeamId: 'team-4',
                status: 'scheduled',
                homeScore: 3,
                awayScore: 0,
              },
            ],
          },
        })
      ) // schedule/week/4
      .mockResolvedValueOnce(
        jsonResponse({
          success: true,
          data: { city: 'Tampa Bay', name: 'Buccaneers', abbreviation: 'TB' },
        })
      ) // franchises/team-3
      .mockResolvedValueOnce(
        jsonResponse({
          success: true,
          data: { city: 'Atlanta', name: 'Falcons', abbreviation: 'ATL' },
        })
      ); // franchises/team-4

    const result = await loadGameInitialization('user-game');

    expect(result.currentWeek).toBe(4);
    // The user's own game must never appear in the background scoreboard.
    expect(result.weekGames.map((g) => g.id)).toEqual(['other-game']);
    expect(result.weekGames[0]).toMatchObject({
      id: 'other-game',
      homeTeamName: 'Tampa Bay Buccaneers',
      awayTeamName: 'Atlanta Falcons',
      homeScore: 3,
      awayScore: 0,
      status: 'scheduled',
    });
  });

  it('resets an in-progress user game before reading the week schedule', async () => {
    fetchMock
      .mockResolvedValueOnce(jsonResponse({ success: true, data: { season: { currentWeek: 2 } } }))
      .mockResolvedValueOnce(jsonResponse({ success: true, data: { status: 'in_progress' } })) // triggers reset
      .mockResolvedValueOnce(jsonResponse({ success: true })) // reset POST
      .mockResolvedValueOnce(jsonResponse({ success: true, data: { games: [] } }));

    await loadGameInitialization('stale-game');

    const urls = fetchMock.mock.calls.map((call) => call[0] as string);
    expect(urls).toContain(`${API}/schedule/game/stale-game/reset`);

    const resetCall = fetchMock.mock.calls.find(
      (call) => call[0] === `${API}/schedule/game/stale-game/reset`
    );
    expect((resetCall?.[1] as RequestInit).method).toBe('POST');
  });

  it('never throws and yields week 1 with an empty scoreboard when the season lookup fails', async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse({}, false));

    const result = await loadGameInitialization('any-game');

    expect(result.currentWeek).toBe(1);
    expect(result.weekGames).toEqual([]);
  });
});
