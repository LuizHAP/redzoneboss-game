import { describe, expect, it } from 'vitest';

import { nameSoundKey, soundex } from './soundex';

describe('soundex', () => {
  it('gives the standard American codes', () => {
    expect(soundex('Robert')).toBe('R163');
    expect(soundex('Rupert')).toBe('R163');
    expect(soundex('Ashcraft')).toBe('A261');
    expect(soundex('Tymczak')).toBe('T522');
    expect(soundex('Pfister')).toBe('P236');
    expect(soundex('Lee')).toBe('L000');
  });

  it('gives sound-alike spellings the same code', () => {
    expect(soundex('Mahomes')).toBe(soundex('Mahomez'));
    expect(soundex('Patrick')).toBe(soundex('Patrik'));
  });
});

describe('nameSoundKey', () => {
  it('codes the first and the last word of a normalized name', () => {
    expect(nameSoundKey('patrik mahomez')).toBe(nameSoundKey('patrick mahomes'));
    expect(nameSoundKey('patrick lavon mahomes')).toBe(nameSoundKey('patrick mahomes'));
    expect(nameSoundKey('patrick mahomes')).not.toBe(nameSoundKey('patrick mills'));
  });
});
