import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { useSimulateRest } from './useSimulateRest';

const advanceWeek = vi.fn();
vi.mock('@game/server/actions/season/advanceWeek', () => ({
  advanceWeek: (input: unknown) => advanceWeek(input),
}));

const TOTAL_WEEKS = 17;
const advanced = (currentWeek: number, transition: string | null = 'round_scheduled') => ({
  ok: true,
  data: { currentWeek, transition },
});

function render() {
  const onFinished = vi.fn();
  const hook = renderHook(() => useSimulateRest({ totalWeeks: TOTAL_WEEKS, onFinished }));
  return { ...hook, onFinished };
}

describe('simulating the rest of the playoffs', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('closes every remaining round in order, naming each, and finishes on the Super Bowl', async () => {
    advanceWeek
      .mockResolvedValueOnce(advanced(19))
      .mockResolvedValueOnce(advanced(20))
      .mockResolvedValueOnce(advanced(21))
      .mockResolvedValueOnce(advanced(22, 'season_completed'));
    const { result, onFinished } = render();

    await act(async () => {
      await result.current.simulateRest(18);
    });

    expect(advanceWeek.mock.calls).toEqual([
      [{ week: 18, via: 'simulate_rest' }],
      [{ week: 19, via: 'simulate_rest' }],
      [{ week: 20, via: 'simulate_rest' }],
      [{ week: 21, via: 'simulate_rest' }],
    ]);
    expect(onFinished).toHaveBeenCalledOnce();
    expect(result.current.isSimulating).toBe(false);
    expect(result.current.failure).toBeNull();
  });

  it('names the round being played while it runs', async () => {
    let release: (value: unknown) => void = () => {};
    advanceWeek.mockReturnValueOnce(new Promise((resolve) => (release = resolve)));
    const { result } = render();

    let running: Promise<void> = Promise.resolve();
    act(() => {
      running = result.current.simulateRest(20);
    });

    expect(result.current.isSimulating).toBe(true);
    expect(result.current.progress).toBe('Playing the Conference Championships...');
    advanceWeek.mockResolvedValueOnce(advanced(22, 'season_completed'));
    await act(async () => {
      release(advanced(21));
      await running;
    });
    expect(advanceWeek).toHaveBeenLastCalledWith({ week: 21, via: 'simulate_rest' });
  });

  it('ignores a second press while it runs', async () => {
    let release: (value: unknown) => void = () => {};
    advanceWeek.mockReturnValueOnce(new Promise((resolve) => (release = resolve)));
    const { result } = render();

    await act(async () => {
      const first = result.current.simulateRest(21);
      void result.current.simulateRest(21);
      release(advanced(22, 'season_completed'));
      await first;
    });

    expect(advanceWeek).toHaveBeenCalledOnce();
  });

  it('stops at the round that failed, and the retry goes on from there to the end', async () => {
    advanceWeek
      .mockResolvedValueOnce(advanced(20))
      .mockResolvedValueOnce({ ok: false, error: 'failed', message: 'Database down' });
    const { result, onFinished } = render();

    await act(async () => {
      await result.current.simulateRest(19);
    });

    expect(result.current.failure).toBe('Database down');
    expect(result.current.isSimulating).toBe(false);
    expect(onFinished).not.toHaveBeenCalled();

    advanceWeek
      .mockResolvedValueOnce(advanced(21))
      .mockResolvedValueOnce(advanced(22, 'season_completed'));
    await act(async () => {
      await result.current.retry();
    });

    expect(advanceWeek.mock.calls.slice(2)).toEqual([
      [{ week: 20, via: 'simulate_rest' }],
      [{ week: 21, via: 'simulate_rest' }],
    ]);
    expect(result.current.failure).toBeNull();
    expect(onFinished).toHaveBeenCalledOnce();
  });

  it('shows a failure with a retry when the advance cannot reach the server', async () => {
    advanceWeek.mockRejectedValueOnce(new Error('Failed to fetch'));
    const { result } = render();

    await act(async () => {
      await result.current.simulateRest(19);
    });

    expect(result.current.failure).toBe('The playoffs did not finish advancing.');
    expect(result.current.isSimulating).toBe(false);
    advanceWeek.mockResolvedValueOnce(advanced(22, 'season_completed'));
    await act(async () => {
      await result.current.retry();
    });
    expect(advanceWeek).toHaveBeenLastCalledWith({ week: 19, via: 'simulate_rest' });
  });

  it('retries from the round it reached when a later advance cannot reach the server', async () => {
    advanceWeek
      .mockResolvedValueOnce(advanced(20))
      .mockRejectedValueOnce(new Error('Failed to fetch'));
    const { result } = render();

    await act(async () => {
      await result.current.simulateRest(19);
    });
    advanceWeek
      .mockResolvedValueOnce(advanced(21))
      .mockResolvedValueOnce(advanced(22, 'season_completed'));
    await act(async () => {
      await result.current.retry();
    });

    expect(advanceWeek.mock.calls[2]).toEqual([{ week: 20, via: 'simulate_rest' }]);
  });

  it('stops quietly when another tab already moved the season on', async () => {
    advanceWeek.mockResolvedValueOnce({
      ok: false,
      error: 'not_allowed',
      message: 'Week 19 is already closed.',
    });
    const { result, onFinished } = render();

    await act(async () => {
      await result.current.simulateRest(19);
    });

    expect(result.current.failure).toBeNull();
    expect(onFinished).toHaveBeenCalledOnce();
  });
});
