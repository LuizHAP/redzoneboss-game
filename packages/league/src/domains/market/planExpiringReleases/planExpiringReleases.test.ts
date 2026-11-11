import { describe, expect, it } from 'vitest';

import { planExpiringReleases } from './planExpiringReleases';
import type { OffseasonPlayer, PlayerChange } from '../../offseason/planOffseason/types';

function change(over: Partial<OffseasonPlayer>, retires = false): PlayerChange {
  const player: OffseasonPlayer = {
    playerId: 'p',
    position: 'WR',
    teamId: 'other',
    status: 'active',
    number: 1,
    age: 27,
    experience: 4,
    rating: 70,
    contractYears: 1,
    gamesPlayed: 10,
    isStarter: false,
    depthChartPosition: 2,
    ...over,
  };
  return { player, age: 28, experience: 5, ratingAfter: 70, contractYears: 3, retires };
}

describe('planExpiringReleases', () => {
  it('releases an AI bench player whose contract ends', () => {
    expect(planExpiringReleases([change({ playerId: 'a' })], 'mine')).toEqual(['a']);
  });

  it.each([
    ['a starter', { isStarter: true }],
    ['a player with years left', { contractYears: 2 }],
    ['a free agent', { status: 'free_agent' }],
    ['a player of the coach', { teamId: 'mine' }],
    ['a player with no team', { teamId: null }],
  ])('keeps %s', (_name, over) => {
    expect(planExpiringReleases([change(over)], 'mine')).toEqual([]);
  });

  it('leaves a retiree to the retirement step', () => {
    expect(planExpiringReleases([change({}, true)], 'mine')).toEqual([]);
  });
});
