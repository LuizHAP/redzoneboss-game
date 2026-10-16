import { describe, expect, it } from 'vitest';

import { wordLineText } from './wordLineText';

describe('wordLineText', () => {
  it('writes each team as its abbreviation', () => {
    const abbreviationOf = (team: 'home' | 'away') => (team === 'home' ? 'CHI' : 'ATL');

    expect(
      wordLineText(['47-YD FG · ', { team: 'away' }, ' 20–17 ', { team: 'home' }], abbreviationOf)
    ).toBe('47-YD FG · ATL 20–17 CHI');
  });
});
