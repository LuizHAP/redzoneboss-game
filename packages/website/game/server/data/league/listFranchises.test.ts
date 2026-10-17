import { beforeEach, describe, expect, it } from 'vitest';

import { listFranchises } from './listFranchises';

import { openServerTestDatabase } from '@game/server/testing/serverTestDatabase';

describe('the franchises', () => {
  beforeEach(async () => {
    await openServerTestDatabase();
  });

  it('are the 32 teams by conference, division and name, each with its stadium', async () => {
    const franchises = await listFranchises();

    expect(franchises).toHaveLength(32);
    const order = franchises.map((team) => `${team.conference}|${team.division}|${team.name}`);
    expect(order).toEqual([...order].sort());
    expect(franchises.every((team) => team.stadiumId.length > 0)).toBe(true);
    expect(franchises.some((team) => 'logoUrl' in team && team.logoUrl === null)).toBe(false);
  });
});
