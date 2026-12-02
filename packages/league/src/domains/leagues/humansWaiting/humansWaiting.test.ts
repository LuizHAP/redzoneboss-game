import { describe, expect, it } from 'vitest';

import { humansWaiting, isOutOfPlayoffs } from './humansWaiting';
import type { WaitingSeat } from './types';

const regular = { status: 'regular', currentWeek: 4 };
const playoffs = { status: 'playoffs', currentWeek: 19 };
const seat = (userId: string, teamId: string | null, readyWeek: number | null): WaitingSeat => ({
  userId,
  teamId,
  readyWeek,
});
const ids = (seats: WaitingSeat[]) => seats.map((s) => s.userId);

describe('humansWaiting', () => {
  it('does not wait for a member with no club', () => {
    const result = humansWaiting([seat('a', null, null), seat('b', 'kc', null)], regular, {});

    expect(ids(result.waiting)).toEqual(['b']);
  });

  it('counts a seat ready when its ready week is the open week', () => {
    const result = humansWaiting([seat('a', 'gb', 4), seat('b', 'kc', null)], regular, {});

    expect(ids(result.waiting)).toEqual(['b']);
  });

  it('waits for a stale ready week', () => {
    expect(ids(humansWaiting([seat('a', 'gb', 3)], regular, {}).waiting)).toEqual(['a']);
  });

  it('puts nobody out in the regular season', () => {
    const finishes = { gb: { playoffSeed: null, playoffFinish: 'wild_card' } };

    expect(ids(humansWaiting([seat('a', 'gb', null)], regular, finishes).waiting)).toEqual(['a']);
  });

  it('does not wait for a human out of the playoffs', () => {
    const finishes = {
      gb: { playoffSeed: null, playoffFinish: null },
      kc: { playoffSeed: 2, playoffFinish: 'divisional' },
      sf: { playoffSeed: 1, playoffFinish: null },
      dal: { playoffSeed: 3, playoffFinish: 'champion' },
    };
    const seats = [seat('a', 'gb', null), seat('b', 'kc', null), seat('c', 'sf', null)];

    expect(ids(humansWaiting(seats, playoffs, finishes).waiting)).toEqual(['c']);
    expect(ids(humansWaiting([seat('d', 'dal', null)], playoffs, finishes).waiting)).toEqual(['d']);
  });

  it('still waits for a club on a bye in the playoffs', () => {
    const finishes = { sf: { playoffSeed: 1, playoffFinish: null } };

    expect(ids(humansWaiting([seat('c', 'sf', null)], playoffs, finishes).waiting)).toEqual(['c']);
  });

  it('waits for nobody with no seats and returns the seat count', () => {
    expect(humansWaiting([], regular, {})).toEqual({ seatCount: 0, waiting: [] });
    expect(humansWaiting([seat('a', 'gb', 4)], regular, {}).seatCount).toBe(1);
  });

  it('reads isOutOfPlayoffs on its own', () => {
    expect(isOutOfPlayoffs('playoffs', null, null)).toBe(true);
    expect(isOutOfPlayoffs('playoffs', 1, 'champion')).toBe(false);
    expect(isOutOfPlayoffs('regular', null, 'wild_card')).toBe(false);
  });
});
