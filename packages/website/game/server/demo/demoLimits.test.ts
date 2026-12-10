import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  DEMO_SNAPS_PER_ADDRESS,
  DEMO_STARTS_PER_ADDRESS,
  forgetDemoLimits,
  refundSnaps,
  reserveSnaps,
  snapsLeft,
  takeSnaps,
  takeStart,
  trackedAddresses,
} from './demoLimits';

const HOUR = 60 * 60 * 1000;

describe('the demo limits', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    forgetDemoLimits();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllEnvs();
  });

  it('lets an address start 10 demos an hour and refuses the 11th', () => {
    const results = Array.from({ length: DEMO_STARTS_PER_ADDRESS + 1 }, () => takeStart('a'));

    expect(DEMO_STARTS_PER_ADDRESS).toBe(10);
    expect(results.slice(0, 10).every(Boolean)).toBe(true);
    expect(results[10]).toBe(false);
  });

  it('counts each address on its own', () => {
    for (let start = 0; start < DEMO_STARTS_PER_ADDRESS; start++) takeStart('a');

    expect(takeStart('a')).toBe(false);
    expect(takeStart('b')).toBe(true);
  });

  it('starts counting again an hour after the first start', () => {
    for (let start = 0; start < DEMO_STARTS_PER_ADDRESS; start++) takeStart('a');

    vi.advanceTimersByTime(HOUR);

    expect(takeStart('a')).toBe(true);
  });

  it('charges the snaps an address plays until none is left', () => {
    expect(snapsLeft('a')).toBe(DEMO_SNAPS_PER_ADDRESS);

    takeSnaps('a', 41);
    expect(snapsLeft('a')).toBe(DEMO_SNAPS_PER_ADDRESS - 41);

    takeSnaps('a', DEMO_SNAPS_PER_ADDRESS);
    expect(snapsLeft('a')).toBe(0);
    expect(snapsLeft('b')).toBe(DEMO_SNAPS_PER_ADDRESS);
  });

  it('gives the snaps back an hour after the first one', () => {
    takeSnaps('a', DEMO_SNAPS_PER_ADDRESS);

    vi.advanceTimersByTime(HOUR);

    expect(snapsLeft('a')).toBe(DEMO_SNAPS_PER_ADDRESS);
  });

  it('drops the addresses whose hour is over when a start comes in', () => {
    takeStart('a');
    takeSnaps('b', 1);
    expect(trackedAddresses()).toBe(2);

    vi.advanceTimersByTime(HOUR);
    takeStart('c');

    expect(trackedAddresses()).toBe(1);
  });

  it('drops the addresses whose hour is over when snaps are charged', () => {
    takeSnaps('a', 1);
    takeStart('b');
    vi.advanceTimersByTime(HOUR);
    takeSnaps('c', 1);

    expect(trackedAddresses()).toBe(1);
  });

  it('reserves snaps at once, so reservations never pass the budget, and refunds the unused', () => {
    const granted = [400, 400, 400].map((wanted) => reserveSnaps('a', wanted));

    expect(granted).toEqual([400, 100, 0]);
    expect(snapsLeft('a')).toBe(0);

    refundSnaps('a', 150);
    expect(snapsLeft('a')).toBe(150);
  });

  it('allows ten times as many in development', () => {
    vi.stubEnv('NODE_ENV', 'development');

    const starts = Array.from({ length: DEMO_STARTS_PER_ADDRESS * 10 + 1 }, () => takeStart('a'));

    expect(starts.filter(Boolean)).toHaveLength(DEMO_STARTS_PER_ADDRESS * 10);
    expect(snapsLeft('b')).toBe(DEMO_SNAPS_PER_ADDRESS * 10);
  });
});
