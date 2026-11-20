import { describe, expect, it } from 'vitest';

import { planCoachExpirations } from './planCoachExpirations';
import type { OffseasonPlayer, PlayerChange } from '../../offseason/planOffseason/types';

function change(id: string, patch: Partial<OffseasonPlayer> = {}, retires = false): PlayerChange {
  return {
    player: {
      playerId: id,
      position: 'WR',
      teamId: 'coach',
      status: 'active',
      number: 1,
      age: 26,
      experience: 3,
      rating: 70,
      contractYears: 1,
      gamesPlayed: 17,
      isStarter: false,
      depthChartPosition: 1,
      ...patch,
    },
    age: 27,
    experience: 4,
    ratingAfter: 70,
    contractYears: 3,
    retires,
  };
}

describe('planCoachExpirations', () => {
  it('applies a renewal and frees the unrenewed', () => {
    const result = planCoachExpirations(
      [change('renewed', { renewalSalary: 5_000_000, renewalYears: 4 }), change('left')],
      'coach',
      'decided'
    );
    expect(result.freed).toEqual(['left']);
    expect(result.changes[0]).toMatchObject({ contractYears: 4, salary: 5_000_000 });
    expect(result.changes[1]?.salary).toBeUndefined();
  });

  it('leaves everyone else alone', () => {
    const others = [
      change('elsewhere', { teamId: 'other' }),
      change('continues', { contractYears: 2 }),
      change('freeAgent', { status: 'free_agent', teamId: null }),
    ];
    const result = planCoachExpirations(others, 'coach', 'decided');
    expect(result.freed).toEqual([]);
    expect(result.changes).toEqual(others);
  });

  it('lets a retiring player retire whatever his renewal says', () => {
    const retiring = change('old', { renewalSalary: 5_000_000, renewalYears: 2 }, true);
    const result = planCoachExpirations([retiring], 'coach', 'decided');
    expect(result.freed).toEqual([]);
    expect(result.changes[0]).toEqual(retiring);
  });

  it('keeps the automatic renewal when nobody decides', () => {
    const plan = [change('left')];
    const result = planCoachExpirations(plan, 'coach', 'automatic');
    expect(result).toEqual({ changes: plan, freed: [] });
  });
});
