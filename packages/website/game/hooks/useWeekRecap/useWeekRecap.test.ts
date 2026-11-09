import type { HubWeekRecap } from '@endzone/shared/types/hub';
import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { useWeekRecap } from './useWeekRecap';

import { makeHubGame } from '@game/__tests__/mocks/hubSnapshot';

import { trackEvent } from '@/lib/analytics/trackEvent';

vi.mock('@/lib/analytics/trackEvent', () => ({ trackEvent: vi.fn() }));

let search = '';
vi.mock('next/navigation', () => ({ useSearchParams: () => new URLSearchParams(search) }));

const weekSeven: HubWeekRecap = {
  week: 7,
  playoffRound: null,
  teamGame: makeHubGame(7, 'CHI', 'GB', 'completed', [20, 27]),
  offReason: null,
  games: [],
  highlights: [],
};

beforeEach(() => {
  vi.mocked(trackEvent).mockClear();
  search = '?recap=7';
  window.history.replaceState(null, '', '/play/dashboard?recap=7&tab=x');
});

describe('useWeekRecap', () => {
  it('opens a recap and counts it once, from the card', () => {
    const { result, rerender } = renderHook(({ recap }) => useWeekRecap(recap, 'team-gb'), {
      initialProps: { recap: weekSeven },
    });
    rerender({ recap: { ...weekSeven } });

    expect(result.current.open).toBe(true);
    expect(trackEvent).toHaveBeenCalledTimes(1);
    expect(trackEvent).toHaveBeenCalledWith('week_recap_viewed', {
      week: 7,
      playoff_round: null,
      via: 'card',
      outcome: 'win',
    });
  });

  it('counts a recap reached from the live game, and the reason a team had no game', () => {
    search = '?recap=18&from=game';
    renderHook(() =>
      useWeekRecap(
        {
          ...weekSeven,
          week: 18,
          playoffRound: 'wild_card',
          teamGame: null,
          offReason: 'firstRoundBye',
        },
        'team-gb'
      )
    );

    expect(trackEvent).toHaveBeenCalledWith('week_recap_viewed', {
      week: 18,
      playoff_round: 'wild_card',
      via: 'live_game',
      outcome: 'first_round_bye',
    });
  });

  it('closes for good and takes the recap out of the address', () => {
    const { result, rerender } = renderHook(({ recap }) => useWeekRecap(recap, 'team-gb'), {
      initialProps: { recap: weekSeven },
    });

    act(() => result.current.close());
    rerender({ recap: { ...weekSeven } });

    expect(result.current.open).toBe(false);
    expect(`${window.location.pathname}${window.location.search}`).toBe('/play/dashboard?tab=x');
    expect(trackEvent).toHaveBeenCalledTimes(1);
  });

  it('stays closed without a recap', () => {
    const { result } = renderHook(() => useWeekRecap(null, 'team-gb'));

    expect(result.current.open).toBe(false);
    expect(trackEvent).not.toHaveBeenCalled();
  });
});
