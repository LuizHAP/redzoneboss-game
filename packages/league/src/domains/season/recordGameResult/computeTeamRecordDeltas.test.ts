import { describe, it, expect } from 'vitest';

import { computeTeamRecordDeltas } from './computeTeamRecordDeltas';

describe('computeTeamRecordDeltas', () => {
  it('gives the home team a win and the away team a loss when home outscores away', () => {
    const [home, away] = computeTeamRecordDeltas({ home: 24, away: 17 }, 'home-1', 'away-1');

    expect(home).toEqual({
      teamId: 'home-1',
      wins: 1,
      losses: 0,
      ties: 0,
      pointsFor: 24,
      pointsAgainst: 17,
    });
    expect(away).toEqual({
      teamId: 'away-1',
      wins: 0,
      losses: 1,
      ties: 0,
      pointsFor: 17,
      pointsAgainst: 24,
    });
  });

  it('gives the away team a win and the home team a loss when away outscores home', () => {
    const [home, away] = computeTeamRecordDeltas({ home: 10, away: 31 }, 'home-1', 'away-1');

    expect(home.wins).toBe(0);
    expect(home.losses).toBe(1);
    expect(away.wins).toBe(1);
    expect(away.losses).toBe(0);
    expect(home.pointsFor).toBe(10);
    expect(home.pointsAgainst).toBe(31);
    expect(away.pointsFor).toBe(31);
    expect(away.pointsAgainst).toBe(10);
  });

  it('records a tie for both teams on equal scores', () => {
    const [home, away] = computeTeamRecordDeltas({ home: 20, away: 20 }, 'home-1', 'away-1');

    for (const delta of [home, away]) {
      expect(delta.wins).toBe(0);
      expect(delta.losses).toBe(0);
      expect(delta.ties).toBe(1);
      expect(delta.pointsFor).toBe(20);
      expect(delta.pointsAgainst).toBe(20);
    }
  });

  it('handles a 0-0 tie', () => {
    const [home, away] = computeTeamRecordDeltas({ home: 0, away: 0 }, 'h', 'a');
    expect(home.ties).toBe(1);
    expect(away.ties).toBe(1);
    expect(home.pointsFor).toBe(0);
    expect(away.pointsAgainst).toBe(0);
  });

  it('carries the given team ids onto the correct side', () => {
    const [home, away] = computeTeamRecordDeltas({ home: 3, away: 6 }, 'eagles', 'cowboys');
    expect(home.teamId).toBe('eagles');
    expect(away.teamId).toBe('cowboys');
  });
});
