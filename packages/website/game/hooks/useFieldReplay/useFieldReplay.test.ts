import type { SimulationEvent, SimulationGameState } from '@endzone/shared/types/simulation';
import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { useFieldReplay } from './useFieldReplay';

import { SUMMARY_AFTER_FINAL_MS } from '@game/lib/gamePlay/finalHighlight';
import { HIGHLIGHT_REPLAY_MS } from '@game/lib/gamePlay/replayLength';
import type { FieldHighlight } from '@game/lib/gamePlay/types';

const touchdown: FieldHighlight = {
  kind: 'touchdown',
  label: 'TOUCHDOWN',
  quarter: 4,
  offenseIsHome: false,
  teamIsHome: false,
  caption: { description: 'Harlan to Reyes, TOUCHDOWN', offense: 'away' },
};
const kneel: FieldHighlight = {
  kind: 'routine',
  label: '',
  quarter: 4,
  offenseIsHome: false,
  teamIsHome: false,
  routine: { badge: ['KNEEL'], team: 'away' },
  caption: { description: 'Harlan kneels.', offense: 'away' },
};
const state = (phase: SimulationGameState['phase']) =>
  ({
    phase,
    score: { home: 17, away: 21 },
    clock: { quarter: 4, timeRemaining: phase === 'game_over' ? 0 : 40 },
  }) as unknown as SimulationGameState;

interface Props {
  highlights: FieldHighlight[];
  gameState: SimulationGameState | null;
  openedFinished?: boolean;
  plays?: SimulationEvent[];
}
const replay = (initialProps: Props) =>
  renderHook(
    ({ highlights, gameState, openedFinished = false, plays = [] }: Props) =>
      useFieldReplay({ fieldHighlights: highlights, gameState, openedFinished, plays }, 'GB'),
    { initialProps }
  );
const logged = (description: string, offenseTeamId: string): SimulationEvent => ({
  timestamp: 0,
  gameId: 'g1',
  quarter: 4,
  time: 'Q4 0:03 MIN',
  eventType: 'play',
  description,
  details: { playType: 'kneel', result: 'kneel', down: 1, distance: 10, offenseTeamId },
});
const advance = (ms: number) =>
  act(() => {
    vi.advanceTimersByTime(ms);
  });

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

// The final summary opened in the render that brought the last play, over its replays, and the
// field never said the game was over
describe('useFieldReplay, the end of the game', () => {
  it("shows FINAL with the score once the last play's replays are over", () => {
    const last = [kneel];
    const { result, rerender } = replay({
      highlights: [touchdown],
      gameState: state('normal_play'),
    });
    rerender({ highlights: last, gameState: state('game_over') });

    expect(result.current.sequence.highlight).toBe(kneel);
    advance(1200);
    expect(result.current.sequence.highlight).toMatchObject({
      kind: 'final',
      label: 'FINAL',
      score: { home: 17, away: 21 },
    });
    expect(result.current.caption?.description).toBe('Harlan kneels.');
  });

  it('opens the final summary 1.6 s after FINAL comes in, not before', () => {
    const { result, rerender } = replay({
      highlights: [touchdown],
      gameState: state('normal_play'),
    });
    rerender({ highlights: [kneel], gameState: state('game_over') });

    advance(1200);
    expect(result.current.summaryReady).toBe(false);
    advance(SUMMARY_AFTER_FINAL_MS - 1);
    expect(result.current.summaryReady).toBe(false);
    advance(1);
    expect(result.current.summaryReady).toBe(true);
  });

  it('shows FINAL at once when the game ends off the field, after Sim to End', () => {
    const highlights = [touchdown];
    const { result, rerender } = replay({ highlights, gameState: state('normal_play') });
    advance(HIGHLIGHT_REPLAY_MS);
    rerender({ highlights, gameState: state('game_over') });

    expect(result.current.sequence.highlight?.kind).toBe('final');
    advance(SUMMARY_AFTER_FINAL_MS);
    expect(result.current.summaryReady).toBe(true);
  });

  it('shows FINAL and the summary at once for a game opened finished', () => {
    const { result, rerender } = replay({ highlights: [], gameState: null });
    rerender({ highlights: [], gameState: state('game_over'), openedFinished: true });

    expect(result.current.sequence.highlight?.kind).toBe('final');
    expect(result.current.summaryReady).toBe(true);
  });

  it('plays the game as it comes while it runs', () => {
    const { result } = replay({ highlights: [touchdown], gameState: state('normal_play') });

    expect(result.current.sequence.highlight).toBe(touchdown);
    advance(HIGHLIGHT_REPLAY_MS * 2);
    expect(result.current.sequence.highlight).toBe(touchdown);
    expect(result.current.summaryReady).toBe(false);
  });

  // A kneel has no replay: the caption stayed on the play before it, under FINAL too
  it('reads a play with no replay, a kneel, in the caption, under FINAL too', () => {
    const before = [touchdown];
    const kneels = [logged('MIN takes a knee', 'MIN')];
    const { result, rerender } = replay({ highlights: before, gameState: state('normal_play') });
    rerender({ highlights: [], gameState: state('normal_play'), plays: kneels });
    expect(result.current.caption).toEqual({ description: 'MIN takes a knee', offense: 'away' });

    rerender({ highlights: [], gameState: state('game_over'), plays: kneels });
    expect(result.current.sequence.highlight?.kind).toBe('final');
    expect(result.current.caption).toEqual({ description: 'MIN takes a knee', offense: 'away' });
  });
});
