import { describe, expect, it } from 'vitest';

import { boxInk } from './boxInk';
import { contrastRatio } from './readableTeamColor';

describe('boxInk', () => {
  it('writes in the second color when it reads on the first', () => {
    expect(boxInk('#0B162A', '#FFB612')).toBe('#FFB612');
  });

  it('falls back to white or near black when the second color does not read', () => {
    expect(boxInk('#A71930', '#000000')).toBe('#ffffff');
    expect(boxInk('#FFB612', '#FFFFFF')).toBe('#0f0505');
  });

  it('always reads at 4.5:1', () => {
    for (const [primary, secondary] of [
      ['#0B162A', '#C83803'],
      ['#203731', '#FFB612'],
      ['#97233F', '#000000'],
      ['#0080C6', '#FFC20E'],
    ] as const) {
      expect(contrastRatio(boxInk(primary, secondary), primary)).toBeGreaterThanOrEqual(4.5);
    }
  });
});
