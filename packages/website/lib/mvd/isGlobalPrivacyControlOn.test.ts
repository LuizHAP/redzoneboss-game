// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';

import { isGlobalPrivacyControlOn } from './isGlobalPrivacyControlOn';

function setSignal(value: unknown) {
  Object.defineProperty(navigator, 'globalPrivacyControl', { configurable: true, value });
}

afterEach(() => {
  delete (navigator as { globalPrivacyControl?: boolean }).globalPrivacyControl;
});

describe('the Global Privacy Control signal', () => {
  it('is on only for true', () => {
    setSignal(true);

    expect(isGlobalPrivacyControlOn()).toBe(true);
  });

  it.each([
    ['undefined', undefined],
    ['false', false],
    ['the string true', 'true'],
  ])('is off for %s', (_label, value) => {
    setSignal(value);

    expect(isGlobalPrivacyControlOn()).toBe(false);
  });
});
