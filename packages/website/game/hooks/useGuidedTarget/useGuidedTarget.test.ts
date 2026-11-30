import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { useGuidedTarget } from './useGuidedTarget';

const place = (
  value: string,
  rect: { top: number; left: number; width: number; height: number }
) => {
  const element = document.createElement('span');
  element.setAttribute('data-guided-game-target', value);
  element.getBoundingClientRect = () =>
    ({
      ...rect,
      right: rect.left + rect.width,
      bottom: rect.top + rect.height,
      x: rect.left,
      y: rect.top,
    }) as DOMRect;
  document.body.append(element);
  return element;
};

const reducedMotion = (matches: boolean) =>
  vi.mocked(window.matchMedia).mockImplementation(
    (query: string) =>
      ({
        matches: matches && query === '(prefers-reduced-motion: reduce)',
        media: query,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      }) as unknown as MediaQueryList
  );

describe('useGuidedTarget', () => {
  const scrollIntoView = vi.fn();

  beforeEach(() => {
    Element.prototype.scrollIntoView = scrollIntoView;
    reducedMotion(false);
  });

  afterEach(() => {
    document.body.innerHTML = '';
    scrollIntoView.mockReset();
    delete (Element.prototype as Partial<Element>).scrollIntoView;
  });

  it('answers the union of every element of the step and scrolls the first into view', () => {
    const first = place('play_call', { top: 500, left: 100, width: 60, height: 24 });
    place('play_call', { top: 498, left: 170, width: 300, height: 30 });
    place('snap', { top: 10, left: 10, width: 10, height: 10 });

    const { result } = renderHook(() => useGuidedTarget('play_call'));

    expect(result.current).toEqual({ top: 498, left: 100, width: 370, height: 30 });
    expect(scrollIntoView).toHaveBeenCalledOnce();
    expect(scrollIntoView.mock.contexts[0]).toBe(first);
    expect(scrollIntoView).toHaveBeenCalledWith({ block: 'center', behavior: 'smooth' });
  });

  it('scrolls at once when the system asks for less motion', () => {
    reducedMotion(true);
    place('speed', { top: 600, left: 40, width: 80, height: 44 });

    renderHook(() => useGuidedTarget('speed'));

    expect(scrollIntoView).toHaveBeenCalledWith({ block: 'center', behavior: 'auto' });
  });

  it('answers null when the step has no element on screen', () => {
    place('snap', { top: 10, left: 10, width: 0, height: 0 });

    expect(renderHook(() => useGuidedTarget('fourth_down')).result.current).toBeNull();
    expect(renderHook(() => useGuidedTarget('snap')).result.current).toBeNull();
  });

  it('measures again when the page scrolls', () => {
    const rect = { top: 600, left: 40, width: 80, height: 44 };
    place('speed', rect);
    const { result } = renderHook(() => useGuidedTarget('speed'));

    rect.top = 300;
    act(() => {
      window.dispatchEvent(new Event('scroll'));
    });

    expect(result.current?.top).toBe(300);
  });
});
