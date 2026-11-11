import { describe, expect, it } from 'vitest';

import { rankingAddress } from './rankingAddress';

describe('the address of a ranking board', () => {
  it('leaves the week board without a query, since it is the default', () => {
    expect(rankingAddress('week')).toBe('/ranking');
  });

  it('names the other boards', () => {
    expect(rankingAddress('season')).toBe('/ranking?board=season');
    expect(rankingAddress('career')).toBe('/ranking?board=career');
  });
});
