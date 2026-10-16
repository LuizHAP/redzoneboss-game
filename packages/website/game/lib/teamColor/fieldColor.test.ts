import { describe, expect, it } from 'vitest';

import { fieldColor } from './fieldColor';

// The replay drew GB's trail green on green and CHI's navy on dark grass: only the white edge showed.
describe('fieldColor', () => {
  it("takes a team's second color when its first blends into the grass", () => {
    expect(fieldColor('#203731', '#FFB612')).toBe('#FFB612'); // GB
    expect(fieldColor('#125740', '#FFFFFF')).toBe('#FFFFFF'); // NYJ
    expect(fieldColor('#0B162A', '#C83803')).toBe('#C83803'); // CHI
    expect(fieldColor('#004C54', '#A5ACAF')).toBe('#A5ACAF'); // PHI
  });

  it('keeps a first color that stands out, and one the second would not beat clearly', () => {
    expect(fieldColor('#A71930', '#000000')).toBe('#A71930'); // ATL
    expect(fieldColor('#D3BC8D', '#101820')).toBe('#D3BC8D'); // NO
    expect(fieldColor('#000000', '#A5ACAF')).toBe('#000000'); // LV
    expect(fieldColor('#002244', '#69BE28')).toBe('#002244'); // SEA
  });
});
