import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { useReplayClock } from './useReplayClock';

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

const advance = (ms: number) =>
  act(() => {
    vi.advanceTimersByTime(ms);
  });

describe('useReplayClock', () => {
  it('stays at 0 when still, and jumps to the end when the time is up', () => {
    const { result } = renderHook(() => useReplayClock(2800, true));

    advance(2700);
    expect(result.current).toBe(0);
    advance(100);
    expect(result.current).toBe(2800);
  });

  // Turning "reduce motion" off while a replay rested played the whole highlight again
  it('keeps an ended replay at its end when the motion setting changes', () => {
    const { result, rerender } = renderHook(({ still }) => useReplayClock(2800, still), {
      initialProps: { still: true },
    });
    advance(2800);

    rerender({ still: false });
    advance(500);
    expect(result.current).toBe(2800);
  });
});
