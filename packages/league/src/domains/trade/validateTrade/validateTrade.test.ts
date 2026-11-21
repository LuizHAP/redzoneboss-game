import { describe, expect, it } from 'vitest';

import { tradePlayer, tradeRoster } from '../tradeTestPlayers';
import type { TradeRosterPlayer, TradeSide } from '../types';
import { validateTrade, type TradeCheck } from './validateTrade';

const CAP = 100_000_000;

function side(teamId: string, players: TradeRosterPlayer[]): TradeSide {
  return { teamId, players, payrollMode: 'current' };
}

function check(overrides: Partial<TradeCheck> = {}): TradeCheck {
  const coach = side('TB', [
    ...tradeRoster('tb', 50, 10),
    tradePlayer('tb-star', { salary: 5_000_000 }),
  ]);
  const other = side('NO', [
    ...tradeRoster('no', 50, 10),
    tradePlayer('no-star', { salary: 4_000_000 }),
  ]);
  return {
    coach,
    otherTeamId: 'NO',
    other,
    give: ['tb-star'],
    receive: ['no-star'],
    cap: CAP,
    ...overrides,
  };
}

describe('validateTrade', () => {
  it('accepts a legal trade', () => {
    expect(validateTrade(check())).toBeNull();
  });

  it('refuses a trade with the own team or a team outside the career', () => {
    expect(validateTrade(check({ otherTeamId: 'TB' }))).toEqual({ reason: 'same_team' });
    expect(validateTrade(check({ other: null }))).toEqual({ reason: 'unknown_team' });
  });

  it('refuses an empty side, too many players and a repeated player', () => {
    expect(validateTrade(check({ give: [] }))).toEqual({ reason: 'empty_side' });
    expect(validateTrade(check({ receive: [] }))).toEqual({ reason: 'empty_side' });
    const eleven = Array.from({ length: 11 }, (_, i) => `tb-a${i + 3}`);
    expect(validateTrade(check({ give: eleven }))).toEqual({ reason: 'too_many_players' });
    expect(validateTrade(check({ give: ['tb-star', 'tb-star'] }))).toEqual({
      reason: 'duplicate_player',
    });
  });

  it('refuses a player who is not on the named team', () => {
    expect(validateTrade(check({ give: ['no-star'], receive: ['tb-a3'] }))).toEqual({
      reason: 'not_on_team',
      teamId: 'TB',
    });
    expect(validateTrade(check({ receive: ['tb-a3'] }))).toEqual({
      reason: 'not_on_team',
      teamId: 'NO',
    });
  });

  it('refuses a player on injured reserve', () => {
    const base = check();
    base.other!.players.push(tradePlayer('no-ir', { status: 'injured_reserve' }));
    expect(validateTrade({ ...base, receive: ['no-ir'] })?.reason).toBe('not_on_team');
  });

  it('refuses a trade that takes the other team over the cap, with the missing amount', () => {
    const base = check();
    const payroll = 60 * 1_000_000 + 4_000_000;
    const cap = payroll + 500_000;
    expect(validateTrade({ ...base, cap })).toEqual({
      reason: 'over_cap',
      teamId: 'NO',
      missing: 500_000,
    });
  });

  it('refuses a trade that takes the coach over the cap', () => {
    const base = check({ give: ['tb-star'], receive: ['no-star'] });
    base.other!.players.find((p) => p.playerId === 'no-star')!.salary = 9_000_000;
    const coachPayroll = 60 * 1_000_000 + 5_000_000;
    expect(validateTrade({ ...base, cap: coachPayroll + 1_000_000 })).toEqual({
      reason: 'over_cap',
      teamId: 'TB',
      missing: 3_000_000,
    });
  });

  it('lets a team over the cap trade its payroll down', () => {
    // Both teams are over a cap of 1; only the Saints' payroll grows.
    expect(validateTrade(check({ cap: 1 }))).toEqual({
      reason: 'over_cap',
      teamId: 'NO',
      missing: 65_000_000 - 1,
    });
  });

  it('counts next season for a team checked on next season payroll', () => {
    const base = check();
    base.coach.payrollMode = 'next_season';
    base.coach.players.forEach((p) => (p.contractYears = 1));
    base.other!.players.find((p) => p.playerId === 'no-star')!.contractYears = 1;
    expect(validateTrade({ ...base, cap: 0 })?.teamId).toBe('NO');
  });

  it('refuses a trade that leaves a roster over 53 active plus 16', () => {
    const coach = side('TB', [...tradeRoster('tb', 53, 16), tradePlayer('tb-x')]);
    coach.players.pop();
    const result = validateTrade(check({ coach, give: ['tb-a3'], receive: ['no-star', 'no-a3'] }));
    expect(result).toEqual({ reason: 'roster_over', teamId: 'TB', active: 54 });
  });

  it('refuses a trade that leaves a team under 46 active', () => {
    const coach = side('TB', tradeRoster('tb', 46, 0));
    const result = validateTrade(check({ coach, give: ['tb-a3', 'tb-a4'], receive: ['no-star'] }));
    expect(result).toEqual({ reason: 'roster_short', teamId: 'TB', lacking: [], active: 45 });
  });

  it('refuses a trade that takes the only K', () => {
    expect(validateTrade(check({ receive: ['no-a1'] }))).toEqual({
      reason: 'roster_short',
      teamId: 'NO',
      lacking: ['K'],
      active: 51,
    });
  });

  it('lets a team already short trade toward a legal roster', () => {
    const coach = side('TB', [...tradeRoster('tb', 40, 0), tradePlayer('tb-star')]);
    expect(validateTrade(check({ coach }))).toBeNull();
  });
});
