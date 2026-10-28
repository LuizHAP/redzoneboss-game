import { act, renderHook } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

import { usePostGameAdvance } from './usePostGameAdvance';

const advance = vi.fn();
vi.mock('@game/hooks/useAdvanceToNextWeek/useAdvanceToNextWeek', () => ({
  useAdvanceToNextWeek: () => ({ advance, isAdvancing: false, advanceMessage: '', failure: null }),
}));

describe('usePostGameAdvance', () => {
  const goToDashboard = vi.fn();
  const goToRecap = vi.fn();
  const setHasViewedStatus = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  async function finish(outcome: unknown) {
    advance.mockResolvedValue(outcome);
    const { result } = renderHook(() =>
      usePostGameAdvance({
        week: 7,
        goToDashboard,
        goToRecap,
        setHasViewedStatus,
        openedFinished: false,
      })
    );
    await act(async () => {
      await result.current.handleViewStatusComplete();
    });
    return result;
  }

  it("goes to the recap of the game's week 1 s after the week closed", async () => {
    const result = await finish({ ok: true, week: 8 });

    expect(advance).toHaveBeenCalledWith({ week: 7, games: [] });
    expect(setHasViewedStatus).toHaveBeenCalledWith(true);
    expect(result.current.isAdvancing).toBe(true);
    act(() => {
      vi.advanceTimersByTime(999);
    });
    expect(goToRecap).not.toHaveBeenCalled();
    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(goToRecap).toHaveBeenCalledWith(7);
    expect(goToDashboard).not.toHaveBeenCalled();
  });

  it('goes to HQ without a recap 1 s after a failed advance', async () => {
    await finish({ ok: false, message: 'Error advancing week' });

    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(goToDashboard).toHaveBeenCalledTimes(1);
    expect(goToRecap).not.toHaveBeenCalled();
  });

  // Reopening a finished game and pressing its summary's button closed the week from a reload,
  // and would close a past week again.
  it('goes back to HQ without advancing anything for a game that was over when it opened', async () => {
    const { result } = renderHook(() =>
      usePostGameAdvance({
        week: 7,
        goToDashboard,
        goToRecap,
        setHasViewedStatus,
        openedFinished: true,
      })
    );

    await act(async () => {
      await result.current.handleViewStatusComplete();
    });

    expect(advance).not.toHaveBeenCalled();
    expect(setHasViewedStatus).toHaveBeenCalledWith(true);
    expect(goToDashboard).toHaveBeenCalledTimes(1);
    expect(goToRecap).not.toHaveBeenCalled();
  });
});
