import { describe, expect, it } from 'vitest';

import { cleanGroupName } from './groupName';

describe('cleanGroupName', () => {
  it('trims the name', () => {
    expect(cleanGroupName('  Os Amigos  ')).toBe('Os Amigos');
  });

  it('keeps 3 and 30 characters', () => {
    expect(cleanGroupName('abc')).toBe('abc');
    expect(cleanGroupName('a'.repeat(30))).toBe('a'.repeat(30));
  });

  it.each([
    ['2 characters', 'ab'],
    ['31 characters', 'a'.repeat(31)],
    ['empty', ''],
    ['only spaces', '     '],
    ['2 characters among spaces', '  ab  '],
  ])('gives null for %s', (_label, value) => {
    expect(cleanGroupName(value)).toBeNull();
  });

  it('counts a multi-byte character as one', () => {
    expect(cleanGroupName('çç')).toBeNull();
    expect(cleanGroupName('ççç')).toBe('ççç');
    expect(cleanGroupName('ç'.repeat(30))).toBe('ç'.repeat(30));
    expect(cleanGroupName('😀'.repeat(31))).toBeNull();
    expect(cleanGroupName('😀'.repeat(30))).toBe('😀'.repeat(30));
  });
});
