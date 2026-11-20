import { describe, expect, it } from 'vitest';

import { rosterNeeds } from './rosterNeeds';

const player = (position: string) => ({ position, overall: 70, age: 26 });

describe('what a roster needs', () => {
  it('puts what week 1 requires first, then missing starters, then backups', () => {
    const roster = [player('QB'), player('LT'), player('CB'), player('CB'), player('CB')];

    const needs = rosterNeeds(roster);

    expect(needs.slice(0, 2)).toEqual([
      { position: 'K', kind: 'week1' },
      { position: 'P', kind: 'week1' },
    ]);
    expect(needs).toContainEqual({ position: 'RT', kind: 'starter' });
    expect(needs).toContainEqual({ position: 'QB', kind: 'backup' });
    expect(needs).toContainEqual({ position: 'LT', kind: 'backup' });
    expect(needs.filter((need) => need.position === 'K')).toHaveLength(1);
    const kinds = needs.map((need) => need.kind);
    expect(kinds.indexOf('backup')).toBeGreaterThan(kinds.lastIndexOf('starter'));
  });

  it('leaves out a position with its starters and a backup', () => {
    const roster = [player('QB'), player('QB')];

    expect(rosterNeeds(roster).map((need) => need.position)).not.toContain('QB');
  });
});
