import { describe, expect, it } from 'vitest';

import { isWithinNewAccountWindow } from './newAccountWindow';

const NOW = new Date('2026-12-08T12:00:00Z');
const HOUR = 60 * 60 * 1000;
const ago = (ms: number) => new Date(NOW.getTime() - ms);

describe('the window in which an account is new', () => {
  it.each([
    ['a minute ago', 60_000],
    ['23 hours ago', 23 * HOUR],
    ['one second inside the window', 24 * HOUR - 1000],
  ])('has an account counted %s inside it', (_label, age) => {
    expect(isWithinNewAccountWindow(ago(age), NOW)).toBe(true);
  });

  it.each([
    ['exactly 24 hours ago', 24 * HOUR],
    ['25 hours ago', 25 * HOUR],
    ['two days ago', 48 * HOUR],
  ])('has an account counted %s outside it', (_label, age) => {
    expect(isWithinNewAccountWindow(ago(age), NOW)).toBe(false);
  });

  it('keeps an account counted one second in the future inside it', () => {
    expect(isWithinNewAccountWindow(new Date(NOW.getTime() + 1000), NOW)).toBe(true);
  });
});
