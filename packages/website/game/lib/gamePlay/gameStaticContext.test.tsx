import { renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { useGameActions } from './gameActionsContext';
import { useGameLiveState } from './gameLiveStateContext';
import { useGamePlays } from './gamePlaysContext';
import { GameStaticProvider, useGameStatic } from './gameStaticContext';
import { useGameUiState } from './gameUiStateContext';
import type { BackgroundGame, GameStaticState, TeamInfo } from './types';

import { teamMarkForTest } from '@game/__tests__/utils/teamMarkForTest';

const mockHomeTeam: TeamInfo = {
  id: 'team-1',
  name: 'Home Team',
  city: 'Home City',
  abbreviation: 'HOM',
  primaryColor: '#FF0000',
  secondaryColor: '#0000FF',
  logoUrl: '/home-logo.png',
  standings: { wins: 10, losses: 5, ties: 0 },
};

const mockAwayTeam: TeamInfo = {
  id: 'team-2',
  name: 'Away Team',
  city: 'Away City',
  abbreviation: 'AWY',
  primaryColor: '#00FF00',
  secondaryColor: '#FFFF00',
  logoUrl: '/away-logo.png',
  standings: { wins: 8, losses: 7, ties: 0 },
};

const populatedValue: GameStaticState = {
  gameId: 'game-1',
  homeTeam: mockHomeTeam,
  awayTeam: mockAwayTeam,
  userTeamId: 'team-1',
  backgroundGames: [],
  currentWeek: 5,
  openedFinished: false,
};

function makeWrapper(value: GameStaticState) {
  return function Wrapper({ children }: { children: ReactNode }) {
    return <GameStaticProvider value={value}>{children}</GameStaticProvider>;
  };
}

describe('gameStaticContext', () => {
  it('provides all six static fields to consumers', () => {
    const { result } = renderHook(() => useGameStatic(), {
      wrapper: makeWrapper(populatedValue),
    });

    expect(result.current.gameId).toBe('game-1');
    expect(result.current.homeTeam).toEqual(mockHomeTeam);
    expect(result.current.awayTeam).toEqual(mockAwayTeam);
    expect(result.current.userTeamId).toBe('team-1');
    expect(result.current.backgroundGames).toEqual([]);
    expect(result.current.currentWeek).toBe(5);
  });

  it('handles a not-yet-initialized game with null identity fields', () => {
    const { result } = renderHook(() => useGameStatic(), {
      wrapper: makeWrapper({
        gameId: null,
        homeTeam: null,
        awayTeam: null,
        userTeamId: null,
        backgroundGames: [],
        currentWeek: 1,
        openedFinished: false,
      }),
    });

    expect(result.current.gameId).toBeNull();
    expect(result.current.homeTeam).toBeNull();
    expect(result.current.awayTeam).toBeNull();
    expect(result.current.userTeamId).toBeNull();
    expect(result.current.currentWeek).toBe(1);
  });

  it('exposes the background games slate', () => {
    const backgroundGames: BackgroundGame[] = [
      {
        id: 'game-2',
        homeTeamId: 'team-3',
        awayTeamId: 'team-4',
        homeTeamName: 'Team 3',
        homeTeamAbbr: 'TM3',
        homeTeam: teamMarkForTest('TM3'),
        awayTeamName: 'Team 4',
        awayTeamAbbr: 'TM4',
        awayTeam: teamMarkForTest('TM4'),
        homeScore: 10,
        awayScore: 7,
        status: 'completed',
      },
    ];

    const { result } = renderHook(() => useGameStatic(), {
      wrapper: makeWrapper({ ...populatedValue, backgroundGames }),
    });

    expect(result.current.backgroundGames).toEqual(backgroundGames);
    expect(result.current.backgroundGames).toHaveLength(1);
  });

  it('keeps the slice reference stable across re-renders of a memoized value', () => {
    // Reference stability is the mechanism behind the phase's re-render win:
    // gamePlayProvider.tsx memoizes this slice, and the context must hand the
    // very same object back so React can bail out of updating consumers.
    // Per D-03 (04-CONTEXT.md) render behavior itself is validated with the
    // manual profiler, so this asserts object identity only.
    const { result, rerender } = renderHook(() => useGameStatic(), {
      wrapper: makeWrapper(populatedValue),
    });

    const first = result.current;
    rerender();
    rerender();

    expect(result.current).toBe(first);
    expect(result.current).toBe(populatedValue);
  });

  it('throws when useGameStatic is called outside GamePlayProvider', () => {
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    expect(() => renderHook(() => useGameStatic())).toThrow(
      'useGameStatic must be used within a GamePlayProvider'
    );

    consoleSpy.mockRestore();
  });
});

describe('gamePlay slice context guards', () => {
  it.each([
    ['useGameStatic', useGameStatic],
    ['useGameLiveState', useGameLiveState],
    ['useGamePlays', useGamePlays],
    ['useGameUiState', useGameUiState],
    ['useGameActions', useGameActions],
  ])('%s throws when used outside GamePlayProvider', (name, hook) => {
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    expect(() => renderHook(() => hook())).toThrow(
      `${name} must be used within a GamePlayProvider`
    );

    consoleSpy.mockRestore();
  });
});
