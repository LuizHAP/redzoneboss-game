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
  const finishedOnTheServer = {
    weekGames: [],
    currentWeek: 3,
    finishedGame: {
      homeScore: 17,
      awayScore: 7,
      quarter: 4,
      boxScore: { home: boxScore(362), away: boxScore(254) },
    },
    liveGame: null,
  };

  beforeEach(() => {
    vi.spyOn(console, 'log').mockImplementation(() => {});
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('shows it over with its stored score, with no coin toss', async () => {
    const { result } = renderHook(() => useGameEngine());

    await act(async () => {
      await result.current.actions.initializeGame(
        'done-game',
        HOME,
        AWAY,
        HOME.id,
        finishedOnTheServer
      );
    });

    const { state } = result.current;
    expect(state.gameState).toMatchObject({ phase: 'game_over', score: { home: 17, away: 7 } });
    expect(state.homeTeamStats?.totalYards).toBe(362);
    expect(state.awayTeamStats?.totalYards).toBe(254);
    expect(state.ceremonyPhase).toBe('none');
    expect(state.openedFinished).toBe(true);
  });
});
