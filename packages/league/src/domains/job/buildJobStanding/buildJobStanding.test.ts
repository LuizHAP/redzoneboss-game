import { describe, expect, it } from 'vitest';

import { buildJobStanding } from './buildJobStanding';

const base = {
  goal: 'playoffs' as const,
  expectedWinRate: 0.5,
  startTrust: 60,
  wins: 0,
  gamesPlayed: 0,
};
const zero = { owner: 0, fans: 0, lockerRoom: 0 };

describe('buildJobStanding', () => {
  it('starts a career at its starting value, stable, with no change shown', () => {
    const standing = buildJobStanding({ ...base, rows: [] });

    expect(standing).toMatchObject({
      owner: 60,
      fans: 60,
      lockerRoom: 60,
      score: 60,
      status: 'stable',
    });
    expect(standing.deltas).toEqual(zero);
    expect(standing.factors).toEqual([]);
  });

  it('shows the last game and the three biggest reasons of the latest ones', () => {
    const factor = (delta: number, week: number) => ({
      week,
      meter: 'owner' as const,
      delta,
      code: 'road_win' as const,
      opponent: 'KC',
    });
    const standing = buildJobStanding({
      ...base,
      wins: 5,
      gamesPlayed: 8,
      rows: [
        {
          trust: { owner: 70, fans: 72, lockerRoom: 65 },
          deltas: { owner: 3, fans: 4, lockerRoom: 0 },
          factors: [factor(3, 8), factor(1, 8)],
        },
        { trust: zero, deltas: zero, factors: [factor(-5, 7), factor(2, 7)] },
      ],
    });

    expect(standing.owner).toBe(70);
    expect(standing.deltas.fans).toBe(4);
    expect(standing.factors.map((f) => f.delta)).toEqual([-5, 3, 2]);
    expect(standing.goalPosition).toBe('ahead');
    expect(standing.expectedWins).toBe(4);
  });
});
