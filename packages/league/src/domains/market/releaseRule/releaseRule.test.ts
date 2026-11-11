import { describe, expect, it } from 'vitest';

import { releaseRule } from './releaseRule';

const wr = { position: 'WR', active: true };

describe('releaseRule', () => {
  it('allows a release that leaves the minimum', () => {
    expect(releaseRule({ activeCount: 47, releasing: wr, sameActivePositionCount: 5 })).toBeNull();
  });

  it('refuses a release below the minimum', () => {
    expect(releaseRule({ activeCount: 46, releasing: wr, sameActivePositionCount: 5 })).toBe(
      'min_active'
    );
  });

  it.each([
    ['QB', 'last_qb'],
    ['K', 'last_k'],
    ['P', 'last_p'],
  ])('refuses the last %s', (position, reason) => {
    expect(
      releaseRule({
        activeCount: 53,
        releasing: { position, active: true },
        sameActivePositionCount: 1,
      })
    ).toBe(reason);
  });

  it('allows a quarterback who has a backup', () => {
    expect(
      releaseRule({
        activeCount: 53,
        releasing: { position: 'QB', active: true },
        sameActivePositionCount: 2,
      })
    ).toBeNull();
  });

  it('always allows releasing a player who is not active', () => {
    expect(
      releaseRule({
        activeCount: 46,
        releasing: { position: 'QB', active: false },
        sameActivePositionCount: 1,
      })
    ).toBeNull();
  });
});
