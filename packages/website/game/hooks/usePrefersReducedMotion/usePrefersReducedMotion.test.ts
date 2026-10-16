import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { usePrefersReducedMotion } from './usePrefersReducedMotion';

const original = window.matchMedia;

/** A system setting the test can flip, telling its listeners as the browser does */
function reducedMotionSetting(initially: boolean) {
  const setting = { matches: initially, listeners: new Set<() => void>() };
  window.matchMedia = vi.fn((query: string) => ({
    get matches() {
      return query === '(prefers-reduced-motion: reduce)' && setting.matches;
    },
    media: query,
    onchange: null,
    addEventListener: (_: string, listener: () => void) => setting.listeners.add(listener),
    removeEventListener: (_: string, listener: () => void) => setting.listeners.delete(listener),
    addListener: vi.fn(),
    removeListener: vi.fn(),
    dispatchEvent: vi.fn(),
  })) as unknown as typeof window.matchMedia;
  return (matches: boolean) => {
    setting.matches = matches;
    setting.listeners.forEach((listener) => listener());
  };
}

afterEach(() => {
  window.matchMedia = original;
});

describe('usePrefersReducedMotion', () => {
  it('follows the system setting, and its changes', () => {
    const change = reducedMotionSetting(true);
    const { result } = renderHook(() => usePrefersReducedMotion());
    expect(result.current).toBe(true);

    act(() => change(false));
    expect(result.current).toBe(false);
  });
});
