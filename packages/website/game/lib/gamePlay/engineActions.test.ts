/**
 * Behavioral tests for the extracted `engineActions` load flow.
 *
 * REQ-009 (04-04 Task 2): initializeGame's network/load flow was extracted
 * verbatim into `loadGameInitialization` — same endpoints, same order, same
 * "swallow errors" behavior as the monolith.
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
                homeTeam: { city: 'Tampa Bay', name: 'Buccaneers', abbreviation: 'TB' },
                awayTeam: { city: 'Atlanta', name: 'Falcons', abbreviation: 'ATL' },
              },
            ],
          },
        })
      ); // schedule/week/4

    const result = await loadGameInitialization('user-game');

    // The schedule already names both teams: no request per team (two per game, about 30)
    expect(fetchMock).toHaveBeenCalledTimes(3);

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

  // A game left in progress was reset when its page opened again: its plays were deleted and it
  // started over from the coin toss.
  describe('a game left in progress', () => {
    const inProgress = (saved: object) => {
      fetchMock.mockImplementation(async (url: string) => {
        if (url.endsWith('/schedule/season/current'))
          return jsonResponse({ success: true, data: { season: { currentWeek: 2 } } });
        if (url.endsWith('/games/open-game'))
          return jsonResponse({ success: true, data: { status: 'in_progress' } });
        if (url.endsWith('/simulation/game/open-game/state'))
          return jsonResponse({ success: true, data: saved });
        return jsonResponse({ success: true, data: { games: [] } });
      });
    };
    const urls = () => fetchMock.mock.calls.map((call) => call[0] as string);

    it('reads where the server has it instead of resetting it', async () => {
      const saved = { gameState: { quarter: 2 }, plays: [{ id: 'p1' }], week: [], nextSnap: 14 };
      inProgress(saved);

      const result = await loadGameInitialization('open-game');

      expect(result.liveGame).toEqual(saved);
      expect(urls()).toContain(`${API}/simulation/game/open-game/state`);
      expect(urls().some((url) => url.endsWith('/reset'))).toBe(false);
    });

    it('opens the coin toss when the server started the game over', async () => {
      inProgress({ gameState: { quarter: 1 }, plays: [], week: [], nextSnap: 0 });

      expect((await loadGameInitialization('open-game')).liveGame).toBeNull();
    });
  });

  // Reloading a finished game restarted it, and its result was counted again when replayed.
  it('never asks to restart a finished game', async () => {
    fetchMock.mockImplementation(async (url: string) => {
      if (url.endsWith('/schedule/season/current'))
        return jsonResponse({ success: true, data: { season: { currentWeek: 3 } } });
      if (url.endsWith('/games/done-game'))
        return jsonResponse({ success: true, data: { status: 'completed' } });
      return jsonResponse({ success: true, data: { games: [] } });
    });

    await loadGameInitialization('done-game');

    const urls = fetchMock.mock.calls.map((call) => call[0] as string);
    expect(urls.some((url) => url.endsWith('/reset'))).toBe(false);
  });

  it('returns a finished game with its stored score and box score', async () => {
    const boxScore = { home: { totalYards: 362 }, away: { totalYards: 254 } };
    fetchMock.mockImplementation(async (url: string) => {
      if (url.endsWith('/schedule/season/current'))
        return jsonResponse({ success: true, data: { season: { currentWeek: 3 } } });
      if (url.endsWith('/games/done-game'))
        return jsonResponse({
          success: true,
          data: { status: 'completed', homeScore: 17, awayScore: 7, quarter: 4 },
        });
      if (url.endsWith('/games/done-game/details'))
        return jsonResponse({ success: true, data: { boxScore } });
      return jsonResponse({ success: true, data: { games: [] } });
    });

    const result = await loadGameInitialization('done-game');

    expect(result.finishedGame).toEqual({ homeScore: 17, awayScore: 7, quarter: 4, boxScore });
  });

  it('returns no finished game for a game still to play', async () => {
    fetchMock.mockImplementation(async (url: string) => {
      if (url.endsWith('/schedule/season/current'))
        return jsonResponse({ success: true, data: { season: { currentWeek: 3 } } });
      if (url.endsWith('/games/new-game'))
        return jsonResponse({ success: true, data: { status: 'scheduled' } });
      return jsonResponse({ success: true, data: { games: [] } });
    });

    expect((await loadGameInitialization('new-game')).finishedGame).toBeNull();
  });

  it('never throws and yields week 1 with an empty scoreboard when the season lookup fails', async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse({}, false));

    const result = await loadGameInitialization('any-game');

    expect(result.currentWeek).toBe(1);
    expect(result.weekGames).toEqual([]);
  });
});
