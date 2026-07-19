import { renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { createContextFactory } from './createContextFactory';

interface TestSlice {
  label: string;
  count: number;
}

describe('createContextFactory', () => {
  it('provides the value to consumers of the hook', () => {
    const [Provider, useSlice] = createContextFactory<TestSlice>('TestSlice');
    const value: TestSlice = { label: 'hello', count: 3 };

    const { result } = renderHook(() => useSlice(), {
      wrapper: ({ children }: { children: ReactNode }) => (
        <Provider value={value}>{children}</Provider>
      ),
    });

    expect(result.current).toEqual({ label: 'hello', count: 3 });
  });

  it('passes the value through by reference so upstream memoization is preserved', () => {
    // The Provider must NOT clone or re-wrap the value: gamePlayProvider.tsx
    // relies on reference equality of each memoized slice surviving the
    // Provider boundary. Cloning here would silently defeat Phase 4's
    // entire re-render win.
    const [Provider, useSlice] = createContextFactory<TestSlice>('TestSlice');
    const value: TestSlice = { label: 'stable', count: 1 };

    const { result, rerender } = renderHook(() => useSlice(), {
      wrapper: ({ children }: { children: ReactNode }) => (
        <Provider value={value}>{children}</Provider>
      ),
    });

    const first = result.current;
    expect(first).toBe(value);

    rerender();

    expect(result.current).toBe(first);
  });

  it('exposes a new value when the provided reference changes', () => {
    const [Provider, useSlice] = createContextFactory<TestSlice>('TestSlice');
    let value: TestSlice = { label: 'first', count: 1 };

    const { result, rerender } = renderHook(() => useSlice(), {
      wrapper: ({ children }: { children: ReactNode }) => (
        <Provider value={value}>{children}</Provider>
      ),
    });

    expect(result.current.label).toBe('first');

    value = { label: 'second', count: 2 };
    rerender();

    expect(result.current.label).toBe('second');
    expect(result.current.count).toBe(2);
  });

  it('throws a named guard error when the hook is used outside the Provider', () => {
    const [, useSlice] = createContextFactory<TestSlice>('GameStatic');
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    expect(() => renderHook(() => useSlice())).toThrow(
      'useGameStatic must be used within a GamePlayProvider'
    );

    consoleSpy.mockRestore();
  });

  it('sets React DevTools display names from the slice name', () => {
    const [Provider] = createContextFactory<TestSlice>('GameLiveState');

    expect(Provider.displayName).toBe('GameLiveStateProvider');
  });

  it('keeps separate factory instances isolated from each other', () => {
    const [ProviderA, useSliceA] = createContextFactory<TestSlice>('SliceA');
    const [, useSliceB] = createContextFactory<TestSlice>('SliceB');
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    const wrapper = ({ children }: { children: ReactNode }) => (
      <ProviderA value={{ label: 'a', count: 1 }}>{children}</ProviderA>
    );

    const { result } = renderHook(() => useSliceA(), { wrapper });
    expect(result.current.label).toBe('a');

    // SliceB's context is not satisfied by SliceA's Provider.
    expect(() => renderHook(() => useSliceB(), { wrapper })).toThrow(
      'useSliceB must be used within a GamePlayProvider'
    );

    consoleSpy.mockRestore();
  });
});
