import { renderHook } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';

import { useLiveGameBroadcast } from './useLiveGameBroadcast';

import { freshGame } from '@game/__tests__/mocks/gameActions';
import type { TeamInfo } from '@game/lib/gamePlay/types';

vi.mock('next/navigation', () => import('@game/__tests__/mocks/nextNavigation'));

vi.mock('./usePostGameAdvance', () => ({
  usePostGameAdvance: () => ({
    isAdvancing: false,
    advanceMessage: '',
    handleViewStatusComplete: vi.fn(),
  }),
}));

vi.mock('@game/hooks/useGameKeyboardShortcuts/useGameKeyboardShortcuts', () => ({
  useGameKeyboardShortcuts: vi.fn(),
}));

const initializeGame = vi.fn(() => Promise.resolve());

vi.mock('@game/hooks/useFieldReplay/useFieldReplay', () => ({
  useFieldReplay: () => ({ sequence: null, caption: null, summaryReady: false }),
}));

vi.mock('./useGameSlices', () => ({
  useGameSlices: () => ({
    gameState: null,
    isPlaying: false,
    isPaused: false,
    isLoading: false,
    isAwaitingDecision: false,
    ceremonyPhase: 'coin_toss',
    coinTossResult: null,
    handleCoinTossChoices: vi.fn(),
    proceedToKickoff: vi.fn(),
    proceedToGamePlay: vi.fn(),
    pauseGame: vi.fn(),
    resumeGame: vi.fn(),
    submitDecision: vi.fn(),
    initializeGame,
    homeTeamStats: {},
    awayTeamStats: {},
    plays: [],
    tacticalPrompt: null,
    aiDecisionMaker: null,
    startGame: vi.fn(),
    playNextPlay: vi.fn(),
  }),
}));

const homeTeam: TeamInfo = {
  id: 'team-gb',
  name: 'Packers',
  city: 'Green Bay',
  abbreviation: 'GB',
  primaryColor: '#203731',
  secondaryColor: '#FFB612',
};

const awayTeam: TeamInfo = {
  id: 'team-car',
  name: 'Panthers',
  city: 'Carolina',
  abbreviation: 'CAR',
  primaryColor: '#0085CA',
  secondaryColor: '#101820',
};

describe('useLiveGameBroadcast game initialization', () => {
  // Every state change re-renders the screen; re-initializing on each one wipes the
  // coin toss result and sends the ceremony back to the start.
  it('initializes the game once, not again on every re-render', () => {
    const { rerender } = renderHook(() =>
      useLiveGameBroadcast({
        gameId: 'game-1',
        homeTeam,
        awayTeam,
        userTeamId: 'team-gb',
        initialization: freshGame,
      })
    );

    rerender();
    rerender();

    expect(initializeGame).toHaveBeenCalledTimes(1);
  });
});
