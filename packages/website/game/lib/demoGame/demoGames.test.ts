import { describe, expect, it } from 'vitest';

import {
  beginDemoGame,
  demoGameOf,
  isDemoGame,
  markDemoFinishedSent,
  markDemoSimulated,
  recordDemoAnswer,
} from './demoGames';
import type { StartedDemo } from './types';

import type { SavedPlay } from '@game/lib/gamePlay/readLiveGame';

const teams = { homeTeamId: 'team-kc', awayTeamId: 'team-phi' };
const started = {
  gameId: 'demo-1',
  situation: {
    homeScore: 0,
    awayScore: 0,
    quarter: 1,
    timeRemaining: 900,
    down: 1,
    distance: 10,
    yardLine: 20,
    possession: 'home',
    playCount: 0,
    isCompleted: false,
  },
} as unknown as StartedDemo;

const play = (description: string): SavedPlay => ({
  quarter: 1,
  time: '14:40',
  down: 1,
  distance: 10,
  yardLine: 20,
  playType: 'run',
  result: 'rush',
  yardsGained: 4,
  description,
  teamId: 'team-kc',
  isScoring: false,
});

function answer(overrides: object = {}) {
  return {
    situation: { ...started.situation, playCount: 1 },
    nextSnap: 2,
    gameState: {
      homeScore: 0,
      awayScore: 0,
      quarter: 1,
      timeRemaining: '14:40',
      possession: 'home' as const,
      isCompleted: false,
    },
    nextDown: { down: 2, distance: 6, yardLine: 24 },
    plays: [play('first')],
    ...overrides,
  };
}

describe('the demo game registry', () => {
  it('registers a game when it begins and forgets it when the returned function is called', () => {
    const end = beginDemoGame(started, teams);

    expect(isDemoGame('demo-1')).toBe(true);
    expect(demoGameOf('demo-1')).toMatchObject({ gameId: 'demo-1', nextSnap: 0, how: 'played' });

    end();

    expect(isDemoGame('demo-1')).toBe(false);
    expect(demoGameOf('demo-1')).toBeUndefined();
  });

  it('does not know a game it never began', () => {
    expect(isDemoGame('someone-elses-game')).toBe(false);
  });

  it('replaces the situation and the next snap and appends the plays of each answer', () => {
    const end = beginDemoGame(started, teams);

    recordDemoAnswer('demo-1', answer());
    recordDemoAnswer(
      'demo-1',
      answer({ nextSnap: 3, plays: [play('second')], situation: { playCount: 2 } })
    );

    const game = demoGameOf('demo-1')!;
    expect(game.nextSnap).toBe(3);
    expect(game.situation).toEqual({ playCount: 2 });
    expect(game.plays.map((entry) => entry.description)).toEqual(['first', 'second']);
    expect(game.nextDown).toEqual({ down: 2, distance: 6, yardLine: 24 });
    end();
  });

  it('marks a game as simulated', () => {
    const end = beginDemoGame(started, teams);

    markDemoSimulated('demo-1');

    expect(demoGameOf('demo-1')?.how).toBe('simulated');
    end();
  });

  it('says once that the end of a game was reported', () => {
    const end = beginDemoGame(started, teams);

    expect(markDemoFinishedSent('demo-1')).toBe(true);
    expect(markDemoFinishedSent('demo-1')).toBe(false);
    end();
  });
});
