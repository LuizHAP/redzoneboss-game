import { describe, expect, it } from 'vitest';

import { teamGameOutcome, teamGameResult, teamGameScore } from './teamGameResult';

describe("a team's game in its history", () => {
  it('shows a game not played yet as scheduled, with no score and no tie', () => {
    const game = { status: 'scheduled', teamScore: 0, opponentScore: 0 };

    expect(teamGameResult(game)).toBe('Scheduled');
    expect(teamGameScore(game)).toBeNull();
  });

  it('shows a postponed game as postponed', () => {
    expect(teamGameResult({ status: 'postponed', teamScore: 0, opponentScore: 0 })).toBe(
      'Postponed'
    );
  });

  it('shows a game being played with its score so far', () => {
    expect(teamGameResult({ status: 'in_progress', teamScore: 7, opponentScore: 3 })).toBe(
      '7-3 Live'
    );
  });

  it('shows a finished game with its score and result', () => {
    expect(teamGameResult({ status: 'completed', teamScore: 17, opponentScore: 22 })).toBe(
      '17-22 L'
    );
    expect(teamGameResult({ status: 'completed', teamScore: 27, opponentScore: 19 })).toBe(
      '27-19 W'
    );
    expect(teamGameResult({ status: 'completed', teamScore: 20, opponentScore: 20 })).toBe(
      '20-20 T'
    );
  });

  it('marks only a finished game with its outcome', () => {
    expect(teamGameOutcome({ status: 'completed', teamScore: 27, opponentScore: 19 })).toBe('W');
    expect(teamGameOutcome({ status: 'completed', teamScore: 17, opponentScore: 22 })).toBe('L');
    expect(teamGameOutcome({ status: 'completed', teamScore: 20, opponentScore: 20 })).toBe('T');
    expect(teamGameOutcome({ status: 'in_progress', teamScore: 7, opponentScore: 3 })).toBeNull();
    expect(teamGameOutcome({ status: 'scheduled', teamScore: 0, opponentScore: 0 })).toBeNull();
  });
});
