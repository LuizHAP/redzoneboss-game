import { describe, expect, it } from 'vitest';

import { readMvdCidFromSearch } from './readMvdCidFromSearch';

describe('the id in the address', () => {
  it('reads a valid id that appears once, beside other parameters', () => {
    expect(readMvdCidFromSearch('?mvd_cid=AbCd1234EfGh5678&utm_source=mvd')).toBe(
      'AbCd1234EfGh5678'
    );
  });

  it.each([
    ['too short', '?mvd_cid=abc'],
    ['17 characters', '?mvd_cid=AbCd1234EfGh5678X'],
    ['15 characters', '?mvd_cid=AbCd1234EfGh567'],
    ['a markup sign', '?mvd_cid=AbCd1234EfGh567%3C'],
    ['a space', '?mvd_cid=AbCd1234EfGh567%20'],
    ['twice', '?mvd_cid=AbCd1234EfGh5678&mvd_cid=ZzZz9999YyYy0000'],
    ['no id', ''],
    ['only the sign-in parameters', '?code=x&returnUrl=%2Fplay'],
  ])('answers nothing for %s', (_label, search) => {
    expect(readMvdCidFromSearch(search)).toBeNull();
  });
});
