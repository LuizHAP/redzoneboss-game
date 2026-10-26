import { describe, expect, it } from 'vitest';

import { DIVISIONS, nflRotation } from './nflRotation';

describe('nflRotation', () => {
  it('pairs each division with exactly one partner every year, both ways', () => {
    for (let year = 2026; year < 2040; year++) {
      const rotation = nflRotation(year);
      for (const division of DIVISIONS) {
        const partner = rotation.intraPartner(division);
        expect(partner).not.toBe(division);
        expect(rotation.intraPartner(partner)).toBe(division);
        const nfc = rotation.interOpponent(division, 'AFC');
        expect(rotation.interOpponent(nfc, 'NFC')).toBe(division);
        const seventeenth = rotation.seventeenthOpponent(division, 'AFC');
        expect(seventeenth).not.toBe(nfc);
        expect(rotation.seventeenthOpponent(seventeenth, 'NFC')).toBe(division);
      }
    }
  });

  it('changes the pairings from one year to the next', () => {
    for (let year = 2026; year < 2040; year++) {
      const [now, next] = [nflRotation(year), nflRotation(year + 1)];
      expect(now.intraPartner('East')).not.toBe(next.intraPartner('East'));
      expect(now.interOpponent('East', 'AFC')).not.toBe(next.interOpponent('East', 'AFC'));
    }
  });

  it('lets the AFC host the seventeenth game in odd years', () => {
    expect(nflRotation(2027).afcHostsSeventeenth).toBe(true);
    expect(nflRotation(2028).afcHostsSeventeenth).toBe(false);
  });
});
