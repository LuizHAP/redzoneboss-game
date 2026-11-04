import { describe, expect, it } from 'vitest';

import { normalizeName } from './normalizeName';

describe('normalizeName', () => {
  it('lowercases and collapses the spaces', () => {
    expect(normalizeName('  Patrick   MAHOMES ')).toBe('patrick mahomes');
  });

  it('removes accents and punctuation', () => {
    expect(normalizeName('Audric Estimé')).toBe('audric estime');
    expect(normalizeName("A'Shawn Robinson")).toBe('ashawn robinson');
    expect(normalizeName('A.B. Brown')).toBe('ab brown');
    expect(normalizeName('Smith-Jones')).toBe('smith jones');
  });

  it('drops Jr, Sr and II to V', () => {
    expect(normalizeName('Kenneth Murray, Jr.')).toBe('kenneth murray');
    expect(normalizeName('Odell Beckham Jr')).toBe('odell beckham');
    expect(normalizeName('Robert Griffin III')).toBe('robert griffin');
    expect(normalizeName('Ken Griffey Sr.')).toBe('ken griffey');
    expect(normalizeName('Sam Smith V')).toBe('sam smith');
  });
});
