import { describe, expect, it } from 'vitest';

import { buildOffseasonSummary } from './buildOffseasonSummary';
import type { OffseasonRow } from './types';

function row(
  id: string,
  before: number,
  after: number,
  extra: Partial<OffseasonRow> = {}
): OffseasonRow {
  return {
    player: {
      id,
      firstName: id,
      lastName: 'X',
      position: 'WR',
      number: 10,
      overall: after,
      age: 27,
    },
    ratingBefore: before,
    ratingAfter: after,
    retired: false,
    seasons: 5,
    rookie: null,
    ...extra,
  };
}

const rookie = {
  id: 'rookie',
  firstName: 'J',
  lastName: 'Abara',
  position: 'K',
  number: 2,
  overall: 61,
  age: 22,
};

describe('buildOffseasonSummary', () => {
  it('lists each retirement with the rookie and the slot he took', () => {
    const summary = buildOffseasonSummary(2026, [
      row('kicker', 74, 74, {
        retired: true,
        seasons: 17,
        rookie: { ...rookie, isStarter: true, depth: 1 },
      }),
      row('guard', 66, 64, {
        retired: true,
        rookie: { ...rookie, id: 'r2', position: 'LG', isStarter: false, depth: 2 },
      }),
    ])!;

    expect(summary.year).toBe(2026);
    expect(
      summary.retirements.map((r) => [r.player.id, r.seasons, r.replacedBy.id, r.slot])
    ).toEqual([
      ['kicker', 17, 'rookie', 'starting K'],
      ['guard', 5, 'r2', 'LG2'],
    ]);
  });

  it('keeps the three biggest risers and fallers among the players who stayed', () => {
    const summary = buildOffseasonSummary(2026, [
      row('a', 70, 75),
      row('b', 80, 84),
      row('c', 60, 61),
      row('d', 66, 70),
      row('e', 88, 84),
      row('f', 77, 74),
      row('g', 70, 69),
      row('h', 79, 72),
      row('gone', 70, 90, { retired: true }),
    ])!;

    expect(summary.risers.map((r) => r.player.id)).toEqual(['a', 'b', 'd']);
    expect(summary.fallers.map((r) => r.player.id)).toEqual(['h', 'e', 'f']);
    expect(summary.risers[0]).toMatchObject({ before: 70, after: 75 });
  });

  it('is nothing for a season no offseason opened', () => {
    expect(buildOffseasonSummary(2026, [])).toBeNull();
  });
});
