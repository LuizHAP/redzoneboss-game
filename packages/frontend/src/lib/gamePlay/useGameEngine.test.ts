/**
 * Behavioral test for `useGameEngine`'s `initializeGame` wiring.
 *
 * REQ-009 (04-04 Task 2): initializeGame extracted its network/load flow into
 * `engineActions.loadGameInitialization`, but the composed action (kept in
 * the hook because its `setState` ordering is load-bearing) must still:
 *   - load the background games / current week from that extracted flow,
 *   - store the home/away teams and userTeamId,
 *   - and enter the coin-toss ceremony phase.
 *
 * This exercises the full hook (not just the extracted pure function) so a
 * regression in the engine's own wiring — not just in engineActions.ts — would
 * be caught.
 */

import { act, renderHook } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

import type { TeamInfo } from './types';
import { useGameEngine } from './useGameEngine';

const HOME: TeamInfo = {
  id: 'home-1',
  name: 'Buccaneers',
  city: 'Tampa Bay',
  abbreviation: 'TB',
  primaryColor: '#D50A0A',
  secondaryColor: '#34302B',
};

const AWAY: TeamInfo = {
  id: 'away-1',
  name: 'Falcons',
  city: 'Atlanta',
  abbreviation: 'ATL',
  primaryColor: '#A71930',
  secondaryColor: '#000000',
};

function jsonResponse(body: unknown, ok = true): Response {
  return {
    ok,
    status: ok ? 200 : 500,
    json: async () => body,
  } as Response;
}

describe('useGameEngine — initializeGame', () => {
  let fetchMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    fetchMock = vi.fn().mockResolvedValue(jsonResponse({ success: true }));
    vi.stubGlobal('fetch', fetchMock);
    vi.spyOn(console, 'log').mockImplementation(() => {});
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('loads background games for the current week and enters the coin-toss ceremony phase', async () => {
    fetchMock
      .mockResolvedValueOnce(jsonResponse({ success: true, data: { season: { currentWeek: 4 } } })) // season/current
      .mockResolvedValueOnce(jsonResponse({ success: true, data: { status: 'scheduled' } })) // games/:id
      .mockResolvedValueOnce(
        jsonResponse({
          success: true,
          data: {
            games: [
              {
                id: 'other-game',
                homeTeamId: 'team-3',
                awayTeamId: 'team-4',
                status: 'scheduled',
                homeScore: 0,
                awayScore: 0,
              },
            ],
          },
        })
      ) // schedule/week/4
      .mockResolvedValueOnce(
        jsonResponse({
          success: true,
          data: { city: 'Green Bay', name: 'Packers', abbreviation: 'GB' },
        })
      ) // franchises/team-3
      .mockResolvedValueOnce(
        jsonResponse({
          success: true,
          data: { city: 'Chicago', name: 'Bears', abbreviation: 'CHI' },
        })
      ); // franchises/team-4
    // Remaining calls (start/pause background simulation, fire-and-forget) fall
    // back to the default `mockResolvedValue` above.

    const { result } = renderHook(() => useGameEngine());

    expect(result.current.state.ceremonyPhase).toBe('none');

    await act(async () => {
      await result.current.actions.initializeGame('user-game', HOME, AWAY, HOME.id);
    });

    expect(result.current.state.ceremonyPhase).toBe('coin_toss');
    expect(result.current.state.currentWeek).toBe(4);
    expect(result.current.state.homeTeam).toEqual(HOME);
    expect(result.current.state.awayTeam).toEqual(AWAY);
    expect(result.current.state.userTeamId).toBe(HOME.id);
    expect(result.current.state.gameId).toBe('user-game');
    expect(result.current.state.backgroundGames).toHaveLength(1);
    expect(result.current.state.backgroundGames[0]).toMatchObject({
      id: 'other-game',
      homeTeamName: 'Green Bay Packers',
      awayTeamName: 'Chicago Bears',
    });
    expect(result.current.state.isLoading).toBe(false);
    expect(result.current.state.homeTeamStats).toMatchObject({
      teamId: HOME.id,
      gameId: 'user-game',
    });
    expect(result.current.state.awayTeamStats).toMatchObject({
      teamId: AWAY.id,
      gameId: 'user-game',
    });
  });

  it('still surfaces the coin-toss phase and an empty scoreboard when the season lookup fails', async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse({}, false)); // season/current fails

    const { result } = renderHook(() => useGameEngine());

    await act(async () => {
      await result.current.actions.initializeGame('user-game', HOME, AWAY, HOME.id);
    });

    // The load flow swallows the error (matching the monolith), so the game
    // still becomes playable — it just has no background scoreboard.
    expect(result.current.state.ceremonyPhase).toBe('coin_toss');
    expect(result.current.state.currentWeek).toBe(1);
    expect(result.current.state.backgroundGames).toEqual([]);
    expect(result.current.state.error).toBeNull();
  });
});

describe('useGameEngine — handleCoinTossChoices', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(jsonResponse({ success: true })));
    vi.spyOn(console, 'log').mockImplementation(() => {});
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  async function tossWonByCaller(userTeamId: string | null) {
    const { result } = renderHook(() => useGameEngine());
    await act(async () => {
      await result.current.actions.initializeGame('user-game', HOME, AWAY, userTeamId);
    });

    act(() => {
      result.current.actions.handleCoinTossChoices({
        userCall: 'heads',
        actualResult: 'heads',
        userWonToss: true,
        decision: 'receive',
      });
    });

    return result.current.state.coinTossResult;
  }

  it("gives the toss to the user's team when the user wins the call", async () => {
    expect(await tossWonByCaller(HOME.id)).toMatchObject({
      winningTeamId: HOME.id,
      receivingTeamId: HOME.id,
      kickingTeamId: AWAY.id,
    });
  });

  // Without a user team, the coin toss modal has the away team make the call.
  it('gives the toss to the away team when it wins the call in spectator mode', async () => {
    expect(await tossWonByCaller(null)).toMatchObject({
      winningTeamId: AWAY.id,
      receivingTeamId: AWAY.id,
      kickingTeamId: HOME.id,
    });
  });
});
