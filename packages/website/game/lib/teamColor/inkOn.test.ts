import { describe, expect, it } from 'vitest';

import { inkOn } from './inkOn';

describe('inkOn', () => {
  it('writes white on a dark team color and near black on a light one', () => {
    expect(inkOn('#a71930')).toBe('#ffffff');
    expect(inkOn('#0b162a')).toBe('#ffffff');
    expect(inkOn('#ffb612')).toBe('#0f0505');
    expect(inkOn('#fbbf24')).toBe('#0f0505');
  });
});
