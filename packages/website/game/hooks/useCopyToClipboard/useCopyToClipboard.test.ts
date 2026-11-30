import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { useCopyToClipboard } from './useCopyToClipboard';

const writeText = vi.fn();

beforeEach(() => {
  vi.useFakeTimers();
  writeText.mockReset().mockResolvedValue(undefined);
  Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
});

afterEach(() => {
  vi.useRealTimers();
});

describe('useCopyToClipboard', () => {
  it('writes the value to the clipboard and reads copied for 2 seconds, then idle', async () => {
    const { result } = renderHook(() => useCopyToClipboard());
    expect(result.current.state).toBe('idle');

    await act(async () => {
      await result.current.copy('K7M4QX9P');
    });

    expect(writeText).toHaveBeenCalledWith('K7M4QX9P');
    expect(result.current.state).toBe('copied');
    act(() => {
      vi.advanceTimersByTime(1999);
    });
    expect(result.current.state).toBe('copied');
    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(result.current.state).toBe('idle');
  });

  it('reads refused when the clipboard rejects the write', async () => {
    writeText.mockRejectedValue(new Error('denied'));
    const { result } = renderHook(() => useCopyToClipboard());

    await act(async () => {
      await result.current.copy('K7M4QX9P');
    });

    expect(result.current.state).toBe('refused');
  });

  it('reads refused when the browser has no clipboard', async () => {
    Object.defineProperty(navigator, 'clipboard', { value: undefined, configurable: true });
    const { result } = renderHook(() => useCopyToClipboard());

    await act(async () => {
      await result.current.copy('K7M4QX9P');
    });

    expect(result.current.state).toBe('refused');
  });
});
