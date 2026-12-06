import { describe, expect, it } from 'vitest';

import { instantLevelResolver } from './instantLevelResolver';
import { rosterFixture } from '../teamAggressiveness/rosterFixture';

describe('instantLevelResolver', () => {
  const resolve = instantLevelResolver(
    rosterFixture({ qb: 90, wr: 88, rb: 60, line: 60 }),
    rosterFixture({ qb: 60, wr: 60, rb: 90, line: 88 })
  );

  it('gives the trailing team aggressive and the leading team conservative', () => {
    const late = { quarter: 4, timeRemaining: 200 };

    expect(resolve({ team: 'home', scoreDiff: -10, ...late })).toBe('aggressive');
    expect(resolve({ team: 'away', scoreDiff: 10, ...late })).toBe('conservative');
  });

  it("reads each team's own roster", () => {
    const early = { quarter: 1, timeRemaining: 800, scoreDiff: 0 };

    expect(resolve({ team: 'home', ...early })).toBe('aggressive');
    expect(resolve({ team: 'away', ...early })).toBe('conservative');
  });
});
