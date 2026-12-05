import { describe, expect, it } from 'vitest';

import { automaticLevel } from './automaticLevel';
import { rosterFixture } from './rosterFixture';
import type { AggressivenessLevel } from './types';

const passStrong = rosterFixture({ qb: 90, wr: 88, rb: 60, line: 60 });
const runStrong = rosterFixture({ qb: 60, wr: 60, rb: 90, line: 88 });
const neutral = rosterFixture();

const rosters = { passStrong, runStrong, neutral };

describe('automaticLevel', () => {
  for (const [name, roster] of Object.entries(rosters)) {
    describe(`a ${name} roster`, () => {
      it('is aggressive trailing by 10 with 4:00 left', () => {
        expect(automaticLevel({ roster, scoreDiff: -10, quarter: 4, timeRemaining: 240 })).toBe(
          'aggressive'
        );
      });

      it('is conservative leading by 10 with 4:00 left', () => {
        expect(automaticLevel({ roster, scoreDiff: 10, quarter: 4, timeRemaining: 240 })).toBe(
          'conservative'
        );
      });
    });
  }

  it('two teams with the same profile, tied in the first quarter, are both balanced', () => {
    const input = { scoreDiff: 0, quarter: 1, timeRemaining: 880 };
    expect(automaticLevel({ roster: neutral, ...input })).toBe('balanced');
    expect(automaticLevel({ roster: rosterFixture(), ...input })).toBe('balanced');
  });

  it('a pass-strong and a run-strong team tied early differ, the pass-strong more aggressive', () => {
    const rank: Record<AggressivenessLevel, number> = {
      conservative: 0,
      balanced: 1,
      aggressive: 2,
    };
    const input = { scoreDiff: 0, quarter: 1, timeRemaining: 880 };
    const pass = automaticLevel({ roster: passStrong, ...input });
    const run = automaticLevel({ roster: runStrong, ...input });
    expect(pass).not.toBe(run);
    expect(rank[pass]).toBeGreaterThan(rank[run]);
  });

  it('equal inputs give equal levels', () => {
    const input = { roster: passStrong, scoreDiff: -4, quarter: 4, timeRemaining: 200 };
    expect(automaticLevel(input)).toBe(automaticLevel({ ...input }));
  });

  it('depends on the team score difference alone, never on possession', () => {
    const trailing = automaticLevel({
      roster: neutral,
      scoreDiff: -10,
      quarter: 4,
      timeRemaining: 100,
    });
    const leading = automaticLevel({
      roster: neutral,
      scoreDiff: 10,
      quarter: 4,
      timeRemaining: 100,
    });
    expect([trailing, leading]).toEqual(['aggressive', 'conservative']);
  });

  it('is balanced without a roster when the game is tied early', () => {
    expect(
      automaticLevel({ roster: undefined, scoreDiff: 0, quarter: 2, timeRemaining: 100 })
    ).toBe('balanced');
  });
});
