import { describe, expect, it } from 'vitest';

import { nflOpponents } from './nflOpponents';
import { scheduleLeagueForTest as leagueForTest } from '../../../testing/scheduleLeagueForTest';

describe('nflOpponents', () => {
  it.each([2026, 2027, 2028, 2029])(
    'gives every team 17 games of the NFL formula in %i',
    (year) => {
      const input = leagueForTest(year);
      const games = nflOpponents(input);

      expect(games).toHaveLength(272);
      for (const team of input.teams) {
        const own = games.filter((g) => g.homeTeamId === team.id || g.awayTeamId === team.id);
        const kinds = (kind: string) => own.filter((g) => g.kind === kind).length;
        expect(own).toHaveLength(17);
        expect([
          kinds('division'),
          kinds('intra'),
          kinds('inter'),
          kinds('samePlace'),
          kinds('seventeenth'),
        ]).toEqual([6, 4, 4, 2, 1]);
        const home = own.filter((g) => g.homeTeamId === team.id).length;
        expect(home === 8 || home === 9).toBe(true);
        const rivals = own.filter((g) => g.kind === 'division');
        for (const rival of input.teams.filter(
          (t) =>
            t.division === team.division && t.conference === team.conference && t.id !== team.id
        )) {
          expect(
            rivals.filter((g) => g.homeTeamId === team.id && g.awayTeamId === rival.id)
          ).toHaveLength(1);
          expect(
            rivals.filter((g) => g.awayTeamId === team.id && g.homeTeamId === rival.id)
          ).toHaveLength(1);
        }
        expect(
          new Set(
            own
              .filter((g) => g.kind !== 'division')
              .map((g) => (g.homeTeamId === team.id ? g.awayTeamId : g.homeTeamId))
          ).size
        ).toBe(11);
      }
    }
  );

  it('meets last season’s same-place finishers', () => {
    const games = nflOpponents(leagueForTest(2027)).filter(
      (g) => g.kind === 'samePlace' || g.kind === 'seventeenth'
    );
    expect(games.every((g) => g.homeTeamId.slice(-1) === g.awayTeamId.slice(-1))).toBe(true);
  });
});
