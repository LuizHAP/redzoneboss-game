import { describe, expect, it } from 'vitest';

import { assignKickoffs } from './assignKickoffs';

const THURSDAY = '2026-09-10T00:00:00.000Z';

function week(week: number, count: number, scheduledDate = THURSDAY) {
  return Array.from({ length: count }, (_, i) => ({
    id: `w${week}-g${String(i).padStart(2, '0')}`,
    week,
    scheduledDate,
  }));
}

describe('assignKickoffs', () => {
  it('gives every game of a full week one kickoff in the usual slots', () => {
    const games = week(1, 16);
    const kickoffs = assignKickoffs(games);
    const times = games.map((g) => kickoffs.get(g.id));

    expect(times.every((k) => k !== undefined)).toBe(true);
    expect(times[0]).toEqual({ date: '2026-09-10', time: '8:15 PM' });
    expect(times[14]).toEqual({ date: '2026-09-13', time: '8:20 PM' });
    expect(times[15]).toEqual({ date: '2026-09-14', time: '8:15 PM' });
    const sundayAfternoons = times.slice(1, 14).map((k) => k?.time);
    expect(new Set(sundayAfternoons)).toEqual(new Set(['1:00 PM', '4:05 PM', '4:25 PM']));
    expect(sundayAfternoons.filter((t) => t === '1:00 PM').length).toBeGreaterThan(
      sundayAfternoons.length / 2
    );
  });

  it('returns the same kickoffs for the same games in any order', () => {
    const games = week(3, 14);
    const forward = assignKickoffs(games);
    const backward = assignKickoffs([...games].reverse());

    expect([...backward.entries()].sort()).toEqual([...forward.entries()].sort());
  });

  it('keeps each week apart', () => {
    const games = [...week(1, 16), ...week(2, 16, '2026-09-17T00:00:00.000Z')];
    const kickoffs = assignKickoffs(games);

    expect(kickoffs.get('w2-g00')).toEqual({ date: '2026-09-17', time: '8:15 PM' });
  });

  it('puts a lone playoff game on Sunday evening', () => {
    expect(assignKickoffs(week(22, 1)).get('w22-g00')).toEqual({
      date: '2026-09-13',
      time: '6:30 PM',
    });
  });

  it('fills a short playoff round without gaps', () => {
    const games = week(19, 6);
    const kickoffs = assignKickoffs(games);

    expect(games.every((g) => kickoffs.has(g.id))).toBe(true);
  });
});
