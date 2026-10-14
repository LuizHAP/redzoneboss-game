import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { TeamInfo } from './types';
import { useGameEngine } from './useGameEngine';

const HOME: TeamInfo = {
  id: 'team-cle',
  name: 'Browns',
  city: 'Cleveland',
  abbreviation: 'CLE',
  primaryColor: '#311D00',
  secondaryColor: '#FF3C00',
};

const AWAY: TeamInfo = {
  id: 'team-gb',
  name: 'Packers',
  city: 'Green Bay',
  abbreviation: 'GB',
  primaryColor: '#203731',
  secondaryColor: '#FFB612',
};

const jsonResponse = (body: unknown): Response =>
  ({ ok: true, status: 200, json: async () => body }) as Response;

const boxScore = (totalYards: number) => ({
  totalYards,
  passingYards: 0,
  rushingYards: 0,
  turnovers: 0,
  firstDowns: 0,
  fieldGoalsMade: 0,
  fieldGoalsAttempted: 0,
  possessions: 0,
  punts: 0,
});

// The page of a finished game started a new coin toss and the week's background games, then got
// stuck on a made-up kickoff.
describe('useGameEngine — opening a finished game', () => {
  let urls: string[];

  beforeEach(() => {
    urls = [];
    vi.stubGlobal(
      'fetch',
      vi.fn((url: string) => {
        urls.push(url);
        if (url.endsWith('/schedule/season/current'))
          return Promise.resolve(
            jsonResponse({ success: true, data: { season: { currentWeek: 3 } } })
          );
        if (url.endsWith('/games/done-game'))
          return Promise.resolve(
            jsonResponse({
              success: true,
              data: { status: 'completed', homeScore: 17, awayScore: 7, quarter: 4 },
            })
          );
        if (url.endsWith('/games/done-game/details'))
          return Promise.resolve(
            jsonResponse({
              success: true,
              data: { boxScore: { home: boxScore(362), away: boxScore(254) } },
            })
          );
        return Promise.resolve(jsonResponse({ success: true, data: { games: [] } }));
      })
    );
    vi.spyOn(console, 'log').mockImplementation(() => {});
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('shows it over with its stored score, with no coin toss and no background games', async () => {
    const { result } = renderHook(() => useGameEngine());

    await act(async () => {
      await result.current.actions.initializeGame('done-game', HOME, AWAY, HOME.id);
    });

    const { state } = result.current;
    expect(state.gameState).toMatchObject({ phase: 'game_over', score: { home: 17, away: 7 } });
    expect(state.homeTeamStats?.totalYards).toBe(362);
    expect(state.awayTeamStats?.totalYards).toBe(254);
    expect(state.ceremonyPhase).toBe('none');
    expect(state.openedFinished).toBe(true);
    expect(urls.some((url) => url.includes('background-simulation'))).toBe(false);
  });
});
