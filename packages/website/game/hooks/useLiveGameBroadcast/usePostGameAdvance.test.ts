import { act, renderHook } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

import { usePostGameAdvance } from './usePostGameAdvance';

const advance = vi.fn();
vi.mock('@game/hooks/useAdvanceToNextWeek/useAdvanceToNextWeek', () => ({
  useAdvanceToNextWeek: () => ({ advance, isAdvancing: false, advanceMessage: '', failure: null }),
}));

describe('usePostGameAdvance', () => {
  const goToDashboard = vi.fn();
  const setHasViewedStatus = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it.each([
    ['a success', { ok: true, week: 8 }],
    ['a failure', { ok: false, message: 'Error advancing week' }],
  ])('goes to HQ 1 s after %s', async (_, outcome) => {
    advance.mockResolvedValue(outcome);
    const { result } = renderHook(() =>
      usePostGameAdvance({ gameId: 'game-1', goToDashboard, setHasViewedStatus })
    );

    await act(async () => {
      await result.current.handleViewStatusComplete();
    });

    expect(advance).toHaveBeenCalledWith({ gameId: 'game-1' });
    expect(setHasViewedStatus).toHaveBeenCalledWith(true);
    expect(result.current.isAdvancing).toBe(true);
    act(() => {
      vi.advanceTimersByTime(999);
    });
    expect(goToDashboard).not.toHaveBeenCalled();
    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(goToDashboard).toHaveBeenCalledTimes(1);
  });
});
