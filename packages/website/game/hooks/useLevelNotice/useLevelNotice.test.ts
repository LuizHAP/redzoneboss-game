import type {
  AggressivenessLevel,
  GameLevelsView,
} from '@endzone/league/services/teamAggressiveness/types';
import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { useLevelNotice } from './useLevelNotice';

const view = (
  home: AggressivenessLevel,
  away: AggressivenessLevel = 'balanced',
  fixed = false
): GameLevelsView => ({
  home: { level: home, fixed },
  away: { level: away, fixed: false },
});

type Props = { levels: GameLevelsView | null; played: object };
const first: Props = { levels: view('balanced'), played: {} };

describe('useLevelNotice', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  const setup = (initial: Props = first) =>
    renderHook((props: Props) => useLevelNotice(props.levels, props.played), {
      initialProps: initial,
    });

  it('names the team, the new level and the mode for a level a played snap changed', () => {
    const { result, rerender } = setup();

    rerender({ levels: view('aggressive'), played: {} });

    expect(result.current?.changes).toEqual([{ team: 'home', level: 'aggressive', fixed: false }]);
  });

  it('announces both teams when both levels changed on the same play', () => {
    const { result, rerender } = setup();

    rerender({ levels: view('conservative', 'aggressive'), played: {} });

    expect(result.current?.changes).toEqual([
      { team: 'home', level: 'conservative', fixed: false },
      { team: 'away', level: 'aggressive', fixed: false },
    ]);
  });

  it('says the level was fixed when the changed team had a fixed level', () => {
    const { result, rerender } = setup();

    rerender({ levels: view('conservative', 'balanced', true), played: {} });

    expect(result.current?.changes).toEqual([{ team: 'home', level: 'conservative', fixed: true }]);
  });

  it('leaves after 5 seconds', () => {
    const { result, rerender } = setup();
    rerender({ levels: view('aggressive'), played: {} });

    act(() => {
      vi.advanceTimersByTime(4900);
    });
    expect(result.current).not.toBeNull();
    act(() => {
      vi.advanceTimersByTime(200);
    });

    expect(result.current).toBeNull();
  });

  it('replaces the first notice with a second change', () => {
    const { result, rerender } = setup();
    rerender({ levels: view('aggressive'), played: {} });
    act(() => {
      vi.advanceTimersByTime(3000);
    });

    rerender({ levels: view('aggressive', 'conservative'), played: {} });
    expect(result.current?.changes).toEqual([
      { team: 'away', level: 'conservative', fixed: false },
    ]);

    act(() => {
      vi.advanceTimersByTime(3000);
    });
    expect(result.current).not.toBeNull();
  });

  it('shows nothing for the first levels read', () => {
    const { result, rerender } = setup({ levels: null, played: {} });

    rerender({ levels: view('aggressive'), played: {} });

    expect(result.current).toBeNull();
  });

  it('shows nothing for a change that did not come with a played snap', () => {
    const played = {};
    const { result, rerender } = setup({ levels: view('balanced'), played });

    rerender({ levels: view('aggressive', 'balanced', true), played });

    expect(result.current).toBeNull();
  });

  it('shows nothing for an unchanged level, and does not repeat on a re-render', () => {
    const { result, rerender } = setup();
    rerender({ levels: view('balanced'), played: {} });
    expect(result.current).toBeNull();

    rerender({ levels: view('aggressive'), played: {} });
    const notice = result.current;
    act(() => {
      vi.advanceTimersByTime(6000);
    });
    rerender({ levels: view('aggressive'), played: {} });

    expect(notice).not.toBeNull();
    expect(result.current).toBeNull();
  });
});
