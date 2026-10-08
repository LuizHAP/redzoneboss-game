import { describe, expect, it } from 'vitest';

import { isValidUsername, toUsername, withSuffix } from './usernameRules';

describe('usernameRules', () => {
  it.each([
    ['luiz', true],
    ['coach_99', true],
    ['ab', false],
    ['abcdefghijklmnopqrstu', false],
    ['luiz.pansarini', false],
    ['luiz-pansarini', false],
  ])('says whether %s fits the users table', (username, valid) => {
    expect(isValidUsername(username)).toBe(valid);
  });

  it.each([
    ['luiz.henrique.pansarini', 'luiz_henrique_pansar'],
    ['coach-99', 'coach_99'],
    ['lh', 'user_lh'],
    ['', 'user_'],
    ['already_valid', 'already_valid'],
  ])('turns %s into %s', (candidate, username) => {
    expect(toUsername(candidate)).toBe(username);
    expect(isValidUsername(toUsername(candidate))).toBe(toUsername(candidate).length >= 3);
  });

  it('keeps a suffixed username within the length limit', () => {
    const suffixed = withSuffix('luiz_henrique_pansar', 'a1b2c3');

    expect(suffixed).toBe('luiz_henrique_a1b2c3');
    expect(isValidUsername(suffixed)).toBe(true);
  });
});
