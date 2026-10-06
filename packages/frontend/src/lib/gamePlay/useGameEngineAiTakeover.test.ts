import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { TeamInfo } from './types';
import { useGameEngine } from './useGameEngine';

const HOME: TeamInfo = {
  id: 'home-1',
  name: 'Packers',
  city: 'Green Bay',
  abbreviation: 'GB',
  primaryColor: '#203731',
  secondaryColor: '#FFB612',
};

const AWAY: TeamInfo = {
  id: 'away-1',
  name: 'Lions',
  city: 'Detroit',
  abbreviation: 'DET',
  primaryColor: '#0076B6',
  secondaryColor: '#B0B7BC',
};

const jsonResponse = (body: unknown): Response =>
  ({ ok: true, status: 200, json: async () => body }) as Response;

const kickoffToTheUser = {
  kickoff: {
    kickDistance: 65,
    returnYards: 0,
    isTouchback: true,
    isReturnTouchdown: false,
    startingYardLine: 30,
    kickingTeam: 'away',
    receivingTeam: 'home',
    description: 'DET kicks it deep for a touchback. GB start at their 30.',
  },
  gameState: {
    homeScore: 0,
    awayScore: 0,
    quarter: 1,
    timeRemaining: '15:00',
    down: 1,
    distance: 10,
    yardLine: 30,
    possession: 'home',
    isCompleted: false,
  },
};

// A run that leaves the user's team on 4th and 2 at the opponent's 2
const toFourthAndGoal = {
  play: {
    quarter: 1,
    time: '9:45',
    down: 3,
    distance: 7,
    yardLine: 93,
    playType: 'run',
    result: 'rush',
    yardsGained: 5,
    description: 'Simmons runs up the middle for 5 yards',
    points: 0,
  },
  gameState: {
    homeScore: 0,
    awayScore: 0,
    quarter: 1,
    timeRemaining: '9:40',
    down: 4,
    distance: 2,
    yardLine: 98,
    possession: 'home',
    isCompleted: false,
  },
  nextDown: { down: 4, distance: 2, yardLine: 98, possession: 'home' },
  followUps: [],
  week: [],
};

// "Let AI decide for me" turned the AI on and decided the 4th down in the browser, by a rule of
// its own: at 0-0 it kicked on 4th and goal from the 2, where NFL teams went for it 79% of the
// time in 2023-25. The play now goes to the server's play caller, as the opponent's 4th downs do.
describe('useGameEngine — the AI taking over a 4th-down decision', () => {
  let playBodies: unknown[];

  beforeEach(() => {
    playBodies = [];
    vi.stubGlobal(
      'fetch',
      vi.fn((url: string, init?: RequestInit) => {
        if (url.endsWith('/kickoff')) {
          return Promise.resolve(jsonResponse({ success: true, data: kickoffToTheUser }));
        }
        if (url.endsWith('/play')) {
          playBodies.push(JSON.parse(String(init?.body)));
          return Promise.resolve(jsonResponse({ success: true, data: toFourthAndGoal }));
        }
        return Promise.resolve(jsonResponse({ success: true }));
      })
    );
    vi.spyOn(console, 'log').mockImplementation(() => {});
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("sends the user's 4th down to the server with no decision of its own", async () => {
    const { result } = renderHook(() => useGameEngine());
    await act(async () => {
      await result.current.actions.initializeGame('user-game', HOME, AWAY, HOME.id);
    });
    act(() => {
      result.current.actions.handleCoinTossChoices({
        userCall: 'heads',
        actualResult: 'heads',
        userWonToss: true,
        decision: 'receive',
      });
    });
    act(() => result.current.actions.proceedToKickoff());
    await waitFor(() => expect(result.current.state.ceremonyPhase).toBe('kickoff_result'));
    act(() => result.current.actions.proceedToGamePlay());
    await waitFor(() => expect(result.current.state.isAwaitingDecision).toBe(true), {
      timeout: 3000,
    });

    act(() => result.current.actions.toggleAiDecisionMaker());

    expect(result.current.state.tacticalPrompt).toBeNull();
    await waitFor(() => expect(playBodies.length).toBeGreaterThanOrEqual(2), { timeout: 3000 });
    act(() => result.current.actions.pauseGame());
    expect(playBodies[1]).toEqual({ playType: 'auto' });
  });
});
