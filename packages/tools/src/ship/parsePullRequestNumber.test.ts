import { describe, expect, it } from 'vitest';

import { parsePullRequestNumber } from './parsePullRequestNumber';

describe('parsePullRequestNumber', () => {
  it('accepts a positive integer', () => {
    expect(parsePullRequestNumber('123')).toBe(123);
  });

  it.each([
    undefined,
    '',
    'abc',
    '0',
    '-1',
    '1.5',
    '12a',
    '#123',
    ' 5',
    '5 ',
    '99999999999999999999',
  ])('rejects %j', (argument) => {
    expect(parsePullRequestNumber(argument)).toBeUndefined();
  });
});
