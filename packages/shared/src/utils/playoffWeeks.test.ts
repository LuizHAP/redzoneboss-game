import { describe, expect, it } from 'vitest';

import { playoffWeekOf, roundOfWeek } from './playoffWeeks';

describe('playoff weeks', () => {
  it('puts the Wild Card the week after the regular season and each round a week later', () => {
    expect(playoffWeekOf(17, 'wild_card')).toBe(18);
    expect(playoffWeekOf(17, 'super_bowl')).toBe(21);
    expect(playoffWeekOf(18, 'wild_card')).toBe(19);
    expect(playoffWeekOf(18, 'super_bowl')).toBe(22);
  });

  it('names the round of a playoff week and nothing for a regular-season week', () => {
    expect(roundOfWeek(18, 17)).toBeNull();
    expect(roundOfWeek(18, 18)).toBeNull();
    expect(roundOfWeek(18, 19)).toBe('wild_card');
    expect(roundOfWeek(18, 21)).toBe('conference');
    expect(roundOfWeek(17, 21)).toBe('super_bowl');
    expect(roundOfWeek(17, 22)).toBeNull();
  });
});
