import { afterEach, describe, expect, it, vi } from 'vitest';

import { settleWithin } from './settleWithin';

afterEach(() => vi.useRealTimers());

describe('settleWithin', () => {
  it('answers what the promise answers in time', async () => {
    expect(await settleWithin(Promise.resolve(true), 2000)).toBe(true);
  });

  it('answers null once the time is up', async () => {
    vi.useFakeTimers();
    const answer = settleWithin(new Promise<boolean>(() => {}), 2000);

    await vi.advanceTimersByTimeAsync(2000);

    expect(await answer).toBeNull();
  });

  it('answers null when the promise fails', async () => {
    expect(await settleWithin(Promise.reject(new Error('down')), 2000)).toBeNull();
  });
});
