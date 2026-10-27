import type { WatchedRound, WatchedScore } from '@endzone/league/services/watchGame/types';
import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { useRoundClock } from './useRoundClock';

const watchRound = vi.fn();
const watchTick = vi.fn();
const watchRoundToEnd = vi.fn();
vi.mock('@game/server/actions/watch/watchRound', () => ({
  watchRound: (input: unknown) => watchRound(input),
}));
vi.mock('@game/server/actions/watch/watchTick', () => ({
  watchTick: (input: unknown) => watchTick(input),
}));
vi.mock('@game/server/actions/watch/watchRoundToEnd', () => ({
  watchRoundToEnd: (input: unknown) => watchRoundToEnd(input),
}));

const score = (kind: WatchedScore['kind'], time: string): WatchedScore => ({
  gameId: 'g1',
  team: 'home',
  kind,
  quarter: 1,
  time,
  description: `${kind} at ${time}`,
});

function round(revealedUntil: number, overrides: Partial<WatchedRound> = {}): WatchedRound {
  return {
    week: 18,
    playoffRound: 'wild_card',
    revealedUntil,
    endsAt: 3600,
    games: [],
    scoring: [],
    complete: false,
    ...overrides,
  };
}

// Each tick answers the round revealed to the clock it asked for.
function ticksFollowTheClock() {
  watchTick.mockImplementation(async ({ until }: { until: number }) => ({
    ok: true,
    data: round(Math.min(until, 3600), { complete: until >= 3600 }),
  }));
}

async function opened(initial = round(0)) {
  watchRound.mockResolvedValue({ ok: true, data: { kind: 'round', round: initial } });
  const hook = renderHook(() => useRoundClock({ week: 18 }));
  await act(async () => {});
  return hook;
}

// React runs the effect that arms the next tick when an act ends, so time passes in short steps.
async function advanceBy(ms: number) {
  for (let left = ms; left > 0; left -= 100) {
    await act(async () => {
      await vi.advanceTimersByTimeAsync(Math.min(100, left));
    });
  }
}

describe("the watched round's clock", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.clearAllMocks();
    ticksFollowTheClock();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('opens the round once and then moves it 20 game seconds every half second', async () => {
    await opened();

    await advanceBy(1500);

    expect(watchRound).toHaveBeenCalledOnce();
    expect(watchTick.mock.calls.map(([input]) => input)).toEqual([
      { week: 18, until: 20 },
      { week: 18, until: 40 },
      { week: 18, until: 60 },
    ]);
  });

  // The round is revealed only up to its last play's start, which trails the clock asked for.
  it('keeps its own clock when the round answers from its last play, behind the clock asked', async () => {
    watchTick.mockImplementation(async ({ until }: { until: number }) => ({
      ok: true,
      data: round(Math.max(1, until - 20)),
    }));
    await opened();

    await advanceBy(1500);

    expect(watchTick.mock.calls.map(([input]) => input.until)).toEqual([20, 40, 60]);
  });

  it('takes at least 90 seconds for a round without scores at the default speed', async () => {
    const { result } = await opened();

    await advanceBy(89_000);
    expect(result.current.round?.complete).toBe(false);
    await advanceBy(1_500);
    expect(result.current.round?.complete).toBe(true);
  });

  // The most scoring Wild Card round measured: 26 ticks with a touchdown, 24 with a field goal.
  it('ends a high-scoring Wild Card round within 150 seconds at the default speed', async () => {
    let tick = 0;
    watchTick.mockImplementation(async ({ until }: { until: number }) => {
      tick += 1;
      const kind = tick % 7 === 0 ? 'touchdown' : tick % 7 === 3 ? 'field_goal' : null;
      return {
        ok: true,
        data: round(Math.min(until, 3600), {
          complete: until >= 3600,
          scoring: kind === null ? [] : [score(kind, '10:00')],
        }),
      };
    });
    const { result } = await opened();

    await advanceBy(150_000);

    expect(tick).toBe(180);
    expect(result.current.round?.complete).toBe(true);
  });

  it('runs faster or slower with the speed', async () => {
    const { result } = await opened();

    act(() => result.current.setSpeed(2));
    await advanceBy(500);
    act(() => result.current.setSpeed(0.5));
    await advanceBy(500);

    expect(watchTick.mock.calls.map(([input]) => input.until)).toEqual([40, 50]);
  });

  it('holds on a touchdown long enough to read it, and less on a field goal', async () => {
    watchTick
      .mockResolvedValueOnce({
        ok: true,
        data: round(15, { scoring: [score('touchdown', '14:45')] }),
      })
      .mockResolvedValueOnce({
        ok: true,
        data: round(30, { scoring: [score('field_goal', '14:30')] }),
      });
    const { result } = await opened();

    await advanceBy(500);
    expect(result.current.feed[0]?.kind).toBe('touchdown');
    await advanceBy(1_600);
    expect(watchTick).toHaveBeenCalledTimes(1);
    await advanceBy(200);
    expect(watchTick).toHaveBeenCalledTimes(2);
    await advanceBy(900);
    expect(watchTick).toHaveBeenCalledTimes(2);
    await advanceBy(200);
    expect(watchTick).toHaveBeenCalledTimes(3);
    expect(result.current.feed.map((entry) => entry.kind)).toEqual(['field_goal', 'touchdown']);
  });

  it('flags only the games that scored in the last tick, not the scores a round opens with', async () => {
    watchTick.mockResolvedValueOnce({
      ok: true,
      data: round(1820, { scoring: [{ ...score('field_goal', '0:10'), gameId: 'g2' }] }),
    });
    const { result } = await opened(round(1800, { scoring: [score('touchdown', '10:00')] }));

    expect(result.current.justScored).toEqual([]);
    await advanceBy(500);
    expect(result.current.justScored).toEqual(['g2']);
  });

  it('stops while paused and goes on when played again', async () => {
    const { result } = await opened();

    act(() => result.current.setPaused(true));
    await advanceBy(3_000);
    expect(watchTick).not.toHaveBeenCalled();
    act(() => result.current.setPaused(false));
    await advanceBy(500);
    expect(watchTick).toHaveBeenCalledOnce();
  });

  it('skips to the end of the round', async () => {
    watchRoundToEnd.mockResolvedValue({ ok: true, data: round(3600, { complete: true }) });
    const { result } = await opened();

    await act(async () => {
      await result.current.skipToEnd();
    });
    await advanceBy(2_000);

    expect(result.current.round?.complete).toBe(true);
    expect(watchTick).not.toHaveBeenCalled();
  });

  it('pauses on a failed tick and goes on from the same clock on retry', async () => {
    watchTick.mockResolvedValueOnce({ ok: false, error: 'failed', message: 'Database down' });
    const { result } = await opened();

    await advanceBy(500);
    expect(result.current.failure).toBe('Database down');
    await advanceBy(2_000);
    expect(watchTick).toHaveBeenCalledOnce();

    act(() => result.current.retry());
    await advanceBy(500);
    expect(watchTick).toHaveBeenLastCalledWith({ week: 18, until: 20 });
    expect(result.current.failure).toBeNull();
  });

  it('says the round could not open when the server cannot be reached', async () => {
    watchRound.mockRejectedValue(new Error('Failed to fetch'));
    const { result } = renderHook(() => useRoundClock({ week: 18 }));
    await act(async () => {});

    expect(result.current.closed).toEqual({
      kind: 'refused',
      message: 'The round could not open.',
    });
  });

  it('pauses with a retry when a tick cannot reach the server', async () => {
    watchTick.mockRejectedValueOnce(new Error('Failed to fetch'));
    const { result } = await opened();

    await advanceBy(500);

    expect(result.current.failure).toBe('The round stopped.');
  });

  it('skips once however many times it is asked while the skip is on its way', async () => {
    let answer: (value: unknown) => void = () => {};
    watchRoundToEnd.mockReturnValue(new Promise((resolve) => (answer = resolve)));
    const { result } = await opened();

    act(() => {
      void result.current.skipToEnd();
      void result.current.skipToEnd();
    });
    expect(result.current.skipping).toBe(true);
    await act(async () => {
      answer({ ok: true, data: round(3600, { complete: true }) });
    });

    expect(watchRoundToEnd).toHaveBeenCalledOnce();
    expect(result.current.skipping).toBe(false);
    expect(result.current.round?.complete).toBe(true);
  });

  it('comes back from a skip that cannot reach the server, with a retry', async () => {
    watchRoundToEnd.mockRejectedValueOnce(new Error('Failed to fetch'));
    const { result } = await opened();

    await act(async () => {
      await result.current.skipToEnd();
    });
    expect(result.current.failure).toBe('The round stopped.');

    act(() => result.current.retry());
    await advanceBy(500);
    expect(watchTick).toHaveBeenCalled();
  });

  it('opens the next round once however many times it is asked while it opens', async () => {
    const { result } = await opened(round(3600, { complete: true }));
    let answer: (value: unknown) => void = () => {};
    watchRound.mockReturnValue(new Promise((resolve) => (answer = resolve)));

    act(() => {
      void result.current.watchNextRound();
      void result.current.watchNextRound();
    });
    expect(result.current.openingNext).toBe(true);
    await act(async () => {
      answer({ ok: true, data: { kind: 'round', round: round(0, { week: 19 }) } });
    });

    expect(watchRound).toHaveBeenCalledTimes(2);
    expect(watchRound).toHaveBeenLastCalledWith({ week: 18 });
    expect(result.current.openingNext).toBe(false);
    expect(result.current.round?.week).toBe(19);
  });

  it('opens a half-watched round where it stands, with its scores so far', async () => {
    const { result } = await opened(round(1800, { scoring: [score('touchdown', '10:00')] }));

    expect(result.current.feed).toHaveLength(1);
    await advanceBy(500);
    expect(watchTick).toHaveBeenCalledWith({ week: 18, until: 1820 });
  });
});
