import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { useHighlightSequence } from './useHighlightSequence';

import { HIGHLIGHT_REPLAY_MS, ROUTINE_REPLAY_MS } from '@game/lib/gamePlay/replayLength';
import type { FieldHighlight } from '@game/lib/gamePlay/types';

const highlight = (label: string): FieldHighlight => ({
  kind: 'big_play',
  label,
  quarter: 1,
  offenseIsHome: true,
  teamIsHome: true,
});

const advance = (ms: number) =>
  act(() => {
    vi.advanceTimersByTime(ms);
  });

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('useHighlightSequence', () => {
  it('plays each highlight for its replay, then rests on the last', () => {
    const first = highlight('+20 YARDS');
    const second = highlight('TOUCHDOWN');
    // One array for the play, as the field gets it, not a new one each render
    const highlights = [first, second];
    const { result } = renderHook(() => useHighlightSequence(highlights));

    expect(result.current).toMatchObject({ highlight: first, resting: false });
    advance(HIGHLIGHT_REPLAY_MS);
    expect(result.current).toMatchObject({ highlight: second, resting: false });
    advance(HIGHLIGHT_REPLAY_MS);
    expect(result.current).toMatchObject({ highlight: second, resting: true });
  });

  // Every replay took the highlight's 2.8 s, so a routine play would have held the field as long
  it('moves on from a routine replay after its own short time', () => {
    const routine: FieldHighlight = { ...highlight(''), kind: 'routine' };
    const touchdown = highlight('TOUCHDOWN');
    const highlights = [routine, touchdown];
    const { result } = renderHook(() => useHighlightSequence(highlights));

    advance(ROUTINE_REPLAY_MS);
    expect(result.current).toMatchObject({ highlight: touchdown, resting: false });
    advance(HIGHLIGHT_REPLAY_MS - 1);
    expect(result.current.resting).toBe(false);
    advance(1);
    expect(result.current.resting).toBe(true);
  });

  it("starts over with the next play's highlights, even one like the last", () => {
    const touchdown = highlight('TOUCHDOWN');
    const { result, rerender } = renderHook(({ list }) => useHighlightSequence(list), {
      initialProps: { list: [touchdown] },
    });
    advance(HIGHLIGHT_REPLAY_MS);
    const restingKey = result.current.replayKey;

    rerender({ list: [{ ...touchdown }] });
    expect(result.current.resting).toBe(false);
    expect(result.current.replayKey).not.toBe(restingKey);
  });

  it('keeps a kick drawn with its players for its whole line-up at detailed', () => {
    const kick: FieldHighlight = {
      ...highlight('PUNT'),
      sketch: {
        formation: 'punt',
        alignment: 'punt_return',
        players: [],
        ball: [],
        air: null,
        hotId: null,
        named: [],
        endT: 0.95,
      },
    };
    const highlights = [kick];
    const { result } = renderHook(() => useHighlightSequence(highlights, 'detailed'));

    advance(HIGHLIGHT_REPLAY_MS);
    expect(result.current.resting).toBe(false);
    advance(4200 - HIGHLIGHT_REPLAY_MS);
    expect(result.current.resting).toBe(true);
  });

  it('shows nothing without highlights', () => {
    const none: FieldHighlight[] = [];
    const { result } = renderHook(() => useHighlightSequence(none));
    expect(result.current.highlight).toBeNull();
  });
});
