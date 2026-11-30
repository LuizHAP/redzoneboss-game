import { describe, expect, it } from 'vitest';

import { isGroupCode, normalizeGroupCode } from './groupCode';
import { GROUP_CODE_ALPHABET } from '../constants/groups';

describe('normalizeGroupCode', () => {
  it('upper-cases a typed code', () => {
    expect(normalizeGroupCode('k7m4qx9p')).toBe('K7M4QX9P');
  });

  it('trims and drops spaces and dashes', () => {
    expect(normalizeGroupCode(' k7m4-qx9p ')).toBe('K7M4QX9P');
    expect(normalizeGroupCode('K7M4 QX9P')).toBe('K7M4QX9P');
  });

  it.each([
    ['7 characters', 'K7M4QX9'],
    ['9 characters', 'K7M4QX9PA'],
    ['an empty string', ''],
  ])('gives null for %s', (_label, value) => {
    expect(normalizeGroupCode(value)).toBeNull();
  });

  it.each(['0', 'O', '1', 'I', 'L'])('gives null for a code holding %s', (symbol) => {
    expect(normalizeGroupCode(`K7M4QX9${symbol}`)).toBeNull();
    expect(normalizeGroupCode(`k7m4qx9${symbol.toLowerCase()}`)).toBeNull();
  });
});

describe('isGroupCode', () => {
  it('accepts exactly the 31-symbol alphabet at 8 characters', () => {
    expect(GROUP_CODE_ALPHABET).toHaveLength(31);
    for (const symbol of GROUP_CODE_ALPHABET) {
      expect(isGroupCode(symbol.repeat(8))).toBe(true);
    }
    for (const symbol of '0O1IL-_ abcdefghijklmnopqrstuvwxyz') {
      expect(isGroupCode(symbol.repeat(8))).toBe(false);
    }
    expect(isGroupCode('K7M4QX9')).toBe(false);
    expect(isGroupCode('K7M4QX9PA')).toBe(false);
  });
});
