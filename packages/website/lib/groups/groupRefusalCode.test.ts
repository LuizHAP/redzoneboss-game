import { describe, expect, it } from 'vitest';

import { readGroupRefusalCode } from './groupRefusalCode';

describe('readGroupRefusalCode', () => {
  it.each(['wrong_code', 'locked', 'username_not_chosen', 'not_found'])('knows %s', (code) => {
    expect(readGroupRefusalCode(code)).toBe(code);
  });

  it('knows no other code, nor a missing one', () => {
    expect(readGroupRefusalCode('release_blocked')).toBeNull();
    expect(readGroupRefusalCode('toString')).toBeNull();
    expect(readGroupRefusalCode(undefined)).toBeNull();
  });
});
