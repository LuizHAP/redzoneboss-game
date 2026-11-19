import { createRandomGenerator } from '@endzone/engine/randomGenerator';
import { describe, expect, it } from 'vitest';

import { freshName } from './freshName';
import { ROOKIE_NAMES } from './rookieFullNames';

const full = (name: { firstName: string; lastName: string }) =>
  `${name.firstName} ${name.lastName}`;

describe('freshName', () => {
  it('never repeats a name the career already has', () => {
    const random = createRandomGenerator(3);
    const taken = new Set<string>();
    const names = Array.from({ length: 500 }, () => full(freshName(random, taken)));
    expect(new Set(names).size).toBe(500);
  });

  it('keeps names unique once the career has used every checked name, and every "II" one', () => {
    const taken = new Set(
      ROOKIE_NAMES.flatMap((name) => [name.toLowerCase(), `${name} ii`.toLowerCase()])
    );
    const random = createRandomGenerator(5);
    const names = Array.from({ length: 3 }, () => full(freshName(random, taken)));
    expect(new Set(names).size).toBe(3);
    for (const name of names) expect(name).toMatch(/ III$/);
  });

  it('names only from the names checked against real athletes', () => {
    const random = createRandomGenerator(4);
    const checked = new Set(ROOKIE_NAMES);
    const taken = new Set<string>();
    for (let i = 0; i < 300; i++) expect(checked.has(full(freshName(random, taken)))).toBe(true);
  });
});
