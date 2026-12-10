import { describe, expect, it } from 'vitest';

import { isMvdCid } from './isMvdCid';

describe('a valid mamãe virei dev id', () => {
  it.each(['AbCd1234EfGh5678', '0000000000000000', 'abcdefghijklmnop'])('accepts %s', (value) => {
    expect(isMvdCid(value)).toBe(true);
  });

  it.each([
    ['15 characters', 'AbCd1234EfGh567'],
    ['17 characters', 'AbCd1234EfGh5678X'],
    ['too short', 'abc'],
    ['a space', 'AbCd1234EfGh567 '],
    ['a markup sign', 'AbCd1234EfGh567<'],
    ['an accent', 'AbCd1234EfGh567é'],
    ['a number', 1234567890123456],
    ['undefined', undefined],
  ])('rejects %s', (_label, value) => {
    expect(isMvdCid(value)).toBe(false);
  });
});
