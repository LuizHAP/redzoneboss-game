import { renderHook, act } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';

import type { AdvanceWeekFlowParams } from './advanceWeekFlow';
import type { AdvanceWeekResult } from './types';
import { useAdvanceToNextWeek } from './useAdvanceToNextWeek';

const runAdvanceWeekFlow = vi.fn<(params: AdvanceWeekFlowParams) => Promise<AdvanceWeekResult>>();
vi.mock('./advanceWeekFlow', () => ({
  runAdvanceWeekFlow: (params: AdvanceWeekFlowParams) => runAdvanceWeekFlow(params),
}));

const HQ_WEEK = { week: 7, games: [{ id: 'a', status: 'scheduled', playoffRound: null }] };

describe('useAdvanceToNextWeek', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('surfaces the progress and resets isAdvancing once the flow ends', async () => {
    runAdvanceWeekFlow.mockImplementation(async ({ setMessage }) => {
      setMessage('Advanced to Week 8!');
      return { ok: true, week: 8 };
    });
    const { result } = renderHook(() => useAdvanceToNextWeek());

    let outcome: AdvanceWeekResult | null = null;
    await act(async () => {
      outcome = await result.current.advance(HQ_WEEK);
    });

    expect(runAdvanceWeekFlow).toHaveBeenCalledWith(expect.objectContaining({ start: HQ_WEEK }));
    expect(outcome).toEqual({ ok: true, week: 8 });
    expect(result.current.isAdvancing).toBe(false);
    expect(result.current.advanceMessage).toBe('Advanced to Week 8!');
    expect(result.current.failure).toBeNull();
  });

  it('ignores a second advance while one runs', async () => {
    let finish: (result: AdvanceWeekResult) => void = () => {};
    runAdvanceWeekFlow.mockImplementation(
      () => new Promise<AdvanceWeekResult>((resolve) => (finish = resolve))
    );
    const { result } = renderHook(() => useAdvanceToNextWeek());

    let first: Promise<AdvanceWeekResult | null> | undefined;
    let second: AdvanceWeekResult | null | undefined;
    await act(async () => {
      first = result.current.advance(HQ_WEEK);
      second = await result.current.advance(HQ_WEEK);
    });
    expect(result.current.isAdvancing).toBe(true);
    await act(async () => {
      finish({ ok: true, week: 8 });
      await first;
    });

    expect(second).toBeNull();
    expect(runAdvanceWeekFlow).toHaveBeenCalledOnce();
    expect(result.current.isAdvancing).toBe(false);
  });

  it('keeps the failure until the next attempt', async () => {
    runAdvanceWeekFlow.mockResolvedValueOnce({ ok: false, message: 'Week 7 is still playing' });
    const { result } = renderHook(() => useAdvanceToNextWeek());

    await act(async () => {
      await result.current.advance(HQ_WEEK);
    });
    expect(result.current.failure).toBe('Week 7 is still playing');

    runAdvanceWeekFlow.mockResolvedValueOnce({ ok: true, week: 8 });
    await act(async () => {
      await result.current.advance(HQ_WEEK);
    });
    expect(result.current.failure).toBeNull();
  });
});
