import { describe, expect, it } from 'vitest';

import { injuryNews } from './injury';
import type { WeekInjury } from '../../types';
import { weekInputForTest } from '../../weekNewsForTest';

const hurt = (overrides: Partial<WeekInjury> = {}): WeekInjury => ({
  id: 'i1',
  gameId: 'g1',
  playerId: 'p1',
  teamId: 'a',
  position: 'WR',
  name: 'knee',
  weeksOut: 5,
  returnWeek: 11,
  starter: true,
  ...overrides,
});

const run = (injury: WeekInjury, yourTeamId: string | null = null) =>
  injuryNews(weekInputForTest({ injuries: [injury], yourTeamId }));

describe('injuryNews', () => {
  it('writes a story for a starter out four weeks or more, with the player, team, injury and weeks', () => {
    const [story] = run(hurt());

    expect(story).toMatchObject({
      type: 'injury',
      importance: 1,
      title: 'Pat Passer out 5 weeks with a knee injury',
      teamIds: ['a'],
      playerIds: ['p1'],
      gameId: 'g1',
      subject: 'i1',
      factKey: 'injury:i1',
    });
    expect(story!.body).toContain('Expected back in week 11');
  });

  it('writes a story for a season-ending injury, importance 2, and a starting QB, importance 2', () => {
    const ending = run(hurt({ weeksOut: null, returnWeek: null, name: 'torn ACL' }))[0]!;
    const qb = run(hurt({ position: 'QB', weeksOut: 1, name: 'ankle' }))[0]!;

    expect(ending).toMatchObject({
      importance: 2,
      title: 'Pat Passer out for the season with a torn ACL',
    });
    expect(ending.body).toContain('Out for the season');
    expect(qb).toMatchObject({
      importance: 2,
      title: 'Pat Passer out 1 week with an ankle injury',
    });
  });

  it("writes a story for a starter of the coach's team out one week, and none for another team's", () => {
    const short = hurt({ weeksOut: 1, name: 'concussion' });

    expect(run(short, 'a')[0]?.title).toBe('Pat Passer out 1 week with a concussion');
    expect(run(short, 'b')).toEqual([]);
  });

  it('writes none for a backup of another team out two weeks, even a coach team backup', () => {
    const backup = hurt({ starter: false, weeksOut: 2 });

    expect(run(backup)).toEqual([]);
    expect(run(backup, 'a')).toEqual([]);
  });

  it('writes a story for a backup QB or a backup out for the season', () => {
    expect(run(hurt({ starter: false, position: 'QB', weeksOut: 1 }))).toHaveLength(1);
    expect(run(hurt({ starter: false, weeksOut: null, returnWeek: null }))).toHaveLength(1);
  });
});
