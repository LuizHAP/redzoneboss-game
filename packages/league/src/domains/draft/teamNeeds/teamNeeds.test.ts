import { describe, expect, it } from 'vitest';

import { teamNeedDetails, teamNeeds } from './teamNeeds';

const player = (position: string, overall = 70, age = 26) => ({ position, overall, age });

describe('teamNeeds', () => {
  it('weighs a missing starter above a missing backup', () => {
    const needs = teamNeeds([player('QB'), player('RB')]);
    expect(needs.get('RB')).toBe(6);
    expect(needs.get('FB')).toBe(26);
  });

  it('adds a need for old starters only', () => {
    const needs = teamNeeds([player('QB', 80, 26), player('QB', 60, 36)]);
    expect(needs.get('QB')).toBeUndefined();
    const old = teamNeeds([player('QB', 80, 35)]);
    expect(old.get('QB')).toBe(6 + 4);
  });

  it('has no need at a stocked position', () => {
    const wide = [1, 2, 3, 4].map(() => player('WR'));
    expect(teamNeeds(wide).has('WR')).toBe(false);
  });

  it('explains each need by its parts', () => {
    const details = teamNeedDetails([player('QB', 80, 35), player('RB'), player('RB')]);
    expect(details.get('QB')).toMatchObject({
      missingStarters: 0,
      missingBackups: 1,
      oldStarters: 1,
    });
    expect(details.get('FB')).toMatchObject({ missingStarters: 1, missingBackups: 1 });
  });
});
