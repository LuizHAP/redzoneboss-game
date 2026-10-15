import { afterEach, describe, expect, it } from 'vitest';

import { readShowLiveField, saveShowLiveField } from './liveFieldPreference';

afterEach(() => {
  localStorage.clear();
});

describe('the live field preference', () => {
  it('reads a value it did not write as shown', () => {
    localStorage.setItem('redzone.liveField', 'collapsed');

    expect(readShowLiveField()).toBe(true);
  });

  it('reads back what it saved', () => {
    saveShowLiveField(false);
    expect(readShowLiveField()).toBe(false);

    saveShowLiveField(true);
    expect(readShowLiveField()).toBe(true);
  });
});
