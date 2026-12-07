import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { useRowOutOfView } from './useRowOutOfView';

import {
  installFakeIntersectionObserver,
  type FakeIntersectionObserver,
} from '@game/__tests__/fakeIntersectionObserver';

let fake: FakeIntersectionObserver;
let scroller: HTMLElement;
let row: HTMLElement;

beforeEach(() => {
  fake = installFakeIntersectionObserver();
  scroller = document.createElement('div');
  row = document.createElement('li');
});

afterEach(() => {
  fake.restore();
});

describe('useRowOutOfView', () => {
  it('is null before the first report', () => {
    const { result } = renderHook(() => useRowOutOfView(scroller, row, 58));

    expect(result.current).toBeNull();
  });

  it('is true when the row reports not intersecting, and false when it does', () => {
    const { result } = renderHook(() => useRowOutOfView(scroller, row, 58));

    act(() => fake.report(row, false));
    expect(result.current).toBe(true);

    act(() => fake.report(row, true));
    expect(result.current).toBe(false);
  });

  it('roots the observer on the scroller, with the bar height cut off the bottom', () => {
    renderHook(() => useRowOutOfView(scroller, row, 58));

    expect(fake.observers).toHaveLength(1);
    expect(fake.observers[0]).toMatchObject({
      element: row,
      root: scroller,
      rootMargin: '0px 0px -58px 0px',
    });
  });

  it('disconnects on unmount', () => {
    const { unmount } = renderHook(() => useRowOutOfView(scroller, row, 58));

    unmount();

    expect(fake.observers[0]?.disconnected).toBe(true);
  });

  it('observes the new element when the row changes', () => {
    const other = document.createElement('li');
    const { rerender } = renderHook(({ target }) => useRowOutOfView(scroller, target, 58), {
      initialProps: { target: row },
    });

    rerender({ target: other });

    expect(fake.observers[0]?.disconnected).toBe(true);
    expect(fake.observers[1]).toMatchObject({ element: other, disconnected: false });
  });

  it('is false with no row, and observes nothing', () => {
    const { result } = renderHook(() => useRowOutOfView(scroller, null, 58));

    expect(result.current).toBe(false);
    expect(fake.observers).toHaveLength(0);
  });
});
