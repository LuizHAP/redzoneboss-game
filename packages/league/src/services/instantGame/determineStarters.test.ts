import { convertToSimulationPlayer } from '@endzone/engine/roster/playerConverter';
import { describe, expect, it } from 'vitest';

import { determineStarters } from './determineStarters';

function player(id: string, position: string, overallRating: number) {
  return convertToSimulationPlayer({ id, firstName: id, lastName: id, position, overallRating });
}

// Every game on the site picks its starters here. The WR3 was the best WR that was not the WR2, so
// with three or more WRs the WR1 played twice and the team's third receiver never did.
describe('determineStarters', () => {
  it('puts three different receivers in WR1, WR2 and WR3, best first', () => {
    const { offense } = determineStarters([
      player('wr-70', 'WR', 70),
      player('wr-90', 'WR', 90),
      player('wr-80', 'WR', 80),
    ]);

    expect([offense.wr1, offense.wr2, offense.wr3]).toEqual(['wr-90', 'wr-80', 'wr-70']);
  });

  it('leaves the fourth and fifth receivers out', () => {
    const { offense } = determineStarters([
      player('wr-90', 'WR', 90),
      player('wr-85', 'WR', 85),
      player('wr-80', 'WR', 80),
      player('wr-75', 'WR', 75),
      player('wr-70', 'WR', 70),
    ]);

    expect([offense.wr1, offense.wr2, offense.wr3]).toEqual(['wr-90', 'wr-85', 'wr-80']);
  });

  it('repeats the best receiver as WR3 when the team has only two', () => {
    const { offense } = determineStarters([player('wr-90', 'WR', 90), player('wr-80', 'WR', 80)]);

    expect([offense.wr1, offense.wr2, offense.wr3]).toEqual(['wr-90', 'wr-80', 'wr-90']);
  });

  it('puts the only receiver in every WR slot', () => {
    const { offense } = determineStarters([player('wr-90', 'WR', 90)]);

    expect([offense.wr1, offense.wr2, offense.wr3]).toEqual(['wr-90', 'wr-90', 'wr-90']);
  });

  it('leaves WR3 out when the team has no receiver', () => {
    const { offense } = determineStarters([player('qb-90', 'QB', 90)]);

    expect(offense).not.toHaveProperty('wr3');
  });

  it('keeps the two best at the paired defensive spots and RB, and repeats a lone CB', () => {
    const { offense, defense } = determineStarters([
      player('de-90', 'DE', 90),
      player('de-80', 'DE', 80),
      player('de-70', 'DE', 70),
      player('dt-90', 'DT', 90),
      player('nt-80', 'NT', 80),
      player('olb-90', 'OLB', 90),
      player('olb-80', 'OLB', 80),
      player('cb-90', 'CB', 90),
      player('rb-90', 'RB', 90),
      player('fb-80', 'FB', 80),
    ]);

    expect([defense.de1, defense.de2]).toEqual(['de-90', 'de-80']);
    expect([defense.dt1, defense.dt2]).toEqual(['dt-90', 'nt-80']);
    expect([defense.olb1, defense.olb2]).toEqual(['olb-90', 'olb-80']);
    expect([defense.cb1, defense.cb2]).toEqual(['cb-90', 'cb-90']);
    expect([offense.rb1, offense.rb2]).toEqual(['rb-90', 'fb-80']);
  });
});

describe('determineStarters emergency kicker', () => {
  it('kicks with the punter when the team has no kicker', () => {
    const { specialTeams } = determineStarters([player('qb', 'QB', 90), player('p-60', 'P', 60)]);

    expect(specialTeams.k).toBe('p-60');
    expect(specialTeams.p).toBe('p-60');
  });

  it('punts with the kicker when the team has no punter', () => {
    const { specialTeams } = determineStarters([player('qb', 'QB', 90), player('k-70', 'K', 70)]);

    expect(specialTeams.k).toBe('k-70');
    expect(specialTeams.p).toBe('k-70');
  });

  it('uses the best player when the team has neither', () => {
    const { specialTeams } = determineStarters([player('wr', 'WR', 70), player('qb', 'QB', 90)]);

    expect(specialTeams.k).toBe('qb');
    expect(specialTeams.p).toBe('qb');
  });

  it('keeps the kicker and the punter a team has', () => {
    const { specialTeams } = determineStarters([
      player('qb', 'QB', 99),
      player('k-70', 'K', 70),
      player('p-60', 'P', 60),
    ]);

    expect(specialTeams.k).toBe('k-70');
    expect(specialTeams.p).toBe('p-60');
  });
});
