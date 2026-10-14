import { describe, expect, it } from 'vitest';

import { finishedGameState } from './finishedGame';
import type { FinishedGame, TeamInfo } from './types';

const team = (id: string, abbreviation: string): TeamInfo =>
  ({ id, abbreviation, name: abbreviation, city: abbreviation, primaryColor: '#000' }) as TeamInfo;

const home = team('team-cle', 'CLE');
const away = team('team-gb', 'GB');

const finished: FinishedGame = {
  homeScore: 17,
  awayScore: 7,
  quarter: 4,
  boxScore: {
    home: {
      totalYards: 362,
      passingYards: 241,
      rushingYards: 121,
      turnovers: 1,
      firstDowns: 21,
      fieldGoalsMade: 1,
      fieldGoalsAttempted: 2,
      possessions: 11,
      punts: 4,
    },
    away: {
      totalYards: 254,
      passingYards: 180,
      rushingYards: 74,
      turnovers: 2,
      firstDowns: 15,
      fieldGoalsMade: 0,
      fieldGoalsAttempted: 0,
      possessions: 12,
      punts: 6,
    },
  },
};

describe('finishedGameState', () => {
  it('is the game over with the stored score, and no drive or down left', () => {
    const { gameState } = finishedGameState('game-1', home, away, finished);

    expect(gameState).toMatchObject({
      gameId: 'game-1',
      homeTeamId: 'team-cle',
      awayTeamId: 'team-gb',
      phase: 'game_over',
      clock: { quarter: 4, timeRemaining: 0, isRunning: false },
      score: { home: 17, away: 7 },
      possession: null,
      downAndDistance: null,
      isKickoff: false,
    });
  });

  it('gives each team the stats of its stored box score', () => {
    const { homeTeamStats, awayTeamStats } = finishedGameState('game-1', home, away, finished);

    expect(homeTeamStats).toMatchObject({
      teamId: 'team-cle',
      gameId: 'game-1',
      totalYards: 362,
      passingYards: 241,
      rushingYards: 121,
      turnovers: 1,
      firstDowns: 21,
      fieldGoalsMade: 1,
      fieldGoalAttempts: 2,
      possessions: 11,
      punts: 4,
    });
    expect(awayTeamStats).toMatchObject({ teamId: 'team-gb', totalYards: 254, punts: 6 });
  });

  it('has no stats when the game stored no box score', () => {
    const { homeTeamStats, awayTeamStats } = finishedGameState('game-1', home, away, {
      ...finished,
      boxScore: null,
    });

    expect(homeTeamStats).toBeNull();
    expect(awayTeamStats).toBeNull();
  });
});
