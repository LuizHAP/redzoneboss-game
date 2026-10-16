import type { SimulationEvent } from '@endzone/shared/types/simulation';
import { describe, expect, it } from 'vitest';

import { litPlayIndex } from './litPlay';

const row = (description: string, down?: number): SimulationEvent => ({
  timestamp: 0,
  gameId: 'g1',
  quarter: 4,
  time: 'Q4 2:35 ATL',
  eventType: 'play',
  description,
  details: down === undefined ? { playType: 'kickoff' } : { playType: 'pass', down },
});

describe('litPlayIndex', () => {
  const log = [
    row('Touchback.'),
    row('Harlan pass to Reyes for 9 yards', 1),
    row('Harlan pass to Reyes for 31 yards, TOUCHDOWN', 2),
    row('Extra point is good'),
    row('Touchback.'),
  ];

  it("finds the follow-up on the field among the last play's rows", () => {
    expect(litPlayIndex(log, { description: 'Extra point is good', offense: 'away' })).toBe(3);
  });

  it('finds the snap itself', () => {
    expect(
      litPlayIndex(log, {
        description: 'Harlan pass to Reyes for 31 yards, TOUCHDOWN',
        offense: 'away',
      })
    ).toBe(2);
  });

  it('takes the newest row when two of the last play read the same', () => {
    expect(litPlayIndex(log, { description: 'Touchback.', offense: 'home' })).toBe(4);
  });

  it('lights no row of an older play', () => {
    expect(
      litPlayIndex(log, { description: 'Harlan pass to Reyes for 9 yards', offense: 'away' })
    ).toBe(-1);
    expect(litPlayIndex(log, null)).toBe(-1);
  });

  it('finds the opening kickoff, which has no snap before it', () => {
    expect(litPlayIndex([row('Touchback.')], { description: 'Touchback.', offense: 'home' })).toBe(
      0
    );
  });
});
