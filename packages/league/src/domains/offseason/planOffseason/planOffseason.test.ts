import { createRandomGenerator } from '@endzone/engine/randomGenerator';
import { describe, expect, it } from 'vitest';

import { planOffseason } from './planOffseason';
import type { OffseasonPlayer } from './types';

const rostered: OffseasonPlayer = {
  playerId: 'p-1',
  position: 'WR',
  teamId: 'team-gb',
  status: 'active',
  number: 11,
  age: 26,
  experience: 4,
  rating: 70,
  contractYears: 1,
  gamesPlayed: 17,
  isStarter: true,
  depthChartPosition: 1,
};

function contractAfter(player: OffseasonPlayer): number {
  return planOffseason([player], () => 90, createRandomGenerator(1))[0]!.contractYears;
}

describe('planOffseason', () => {
  it('renews the contract of a rostered player whose deal runs out', () => {
    expect(contractAfter(rostered)).toBe(3);
  });

  // Released free agents came out of every offseason with a new contract and no team.
  it('gives a free agent no contract', () => {
    expect(
      contractAfter({ ...rostered, contractYears: 0, teamId: null, status: 'free_agent' })
    ).toBe(0);
    expect(contractAfter({ ...rostered, contractYears: 0, status: 'free_agent' })).toBe(0);
  });
});
