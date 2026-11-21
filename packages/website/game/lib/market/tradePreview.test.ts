import type { TradePlayerRow, TradesPage, TradeTeamSide } from '@endzone/shared/types/trade';
import { describe, expect, it } from 'vitest';

import { invalidBanner, tradeBanner, type TradeNames } from './tradeOutcome';
import { tradePreview } from './tradePreview';

function row(playerId: string, overrides: Partial<TradePlayerRow> = {}): TradePlayerRow {
  return {
    playerId,
    name: playerId,
    position: 'LB',
    overall: 70,
    age: 27,
    salary: 1_000_000,
    contractYears: 2,
    status: 'active',
    renewalSalary: null,
    ...overrides,
  };
}

function side(teamId: string, shortName: string, extra: TradePlayerRow[]): TradeTeamSide {
  const base = ['QB', 'K', 'P', ...Array.from({ length: 47 }, () => 'LB')].map((position, i) =>
    row(`${teamId}-${i}`, { position })
  );
  const players = [...base, ...extra];
  return {
    teamId,
    name: shortName,
    shortName,
    abbreviation: teamId,
    record: '0-0',
    payrollMode: 'current',
    payroll: players.reduce((sum, p) => sum + p.salary, 0),
    activeCount: players.length,
    practiceSquadCount: 0,
    players,
  };
}

const page: TradesPage = {
  window: { state: 'open', deadlineWeek: 9, closesThisWeek: false, weeksLeft: 4 },
  cap: 100_000_000,
  coach: side('TB', 'Buccaneers', [row('irving', { salary: 1_260_000 })]),
  partner: side('NO', 'Saints', [row('young', { salary: 9_610_000 })]),
  partners: [],
  proposals: [],
};

describe('tradePreview', () => {
  it('shows both payrolls and active counts after the trade', () => {
    const preview = tradePreview(page, ['irving'], ['young']);
    expect(preview.coach).toMatchObject({
      payroll: 50_000_000 + 9_610_000,
      space: 100_000_000 - 59_610_000,
      active: 51,
    });
    expect(preview.partner.payroll).toBe(50_000_000 + 1_260_000);
    expect(preview.invalid).toBeNull();
    expect(preview.empty).toBe(false);
  });

  it('is empty until both sides have a player', () => {
    expect(tradePreview(page, ['irving'], [])).toMatchObject({ empty: true, invalid: null });
  });

  it('finds the over cap trade the server would refuse', () => {
    const tight = { ...page, cap: 55_000_000 };
    expect(tradePreview(tight, ['irving'], ['young']).invalid).toEqual({
      reason: 'over_cap',
      teamId: 'TB',
      missing: 4_610_000,
    });
  });
});

describe('the trade banners', () => {
  const names: TradeNames = {
    coach: 'Buccaneers',
    partner: 'Saints',
    teams: { TB: 'Buccaneers', NO: 'Saints' },
    given: ['Zyon McCollum', 'Bucky Irving'],
    received: ['Chase Young'],
    cap: 301_100_000,
  };

  it('says who moved on a done trade', () => {
    expect(tradeBanner({ accepted: true }, names).text).toBe(
      'Chase Young joins the Buccaneers; Zyon McCollum and Bucky Irving go to the Saints. Contracts stay as they are, and both depth charts are updated.'
    );
  });

  it('tells a close refusal from a far one', () => {
    expect(tradeBanner({ accepted: false, reason: 'refused', gap: 'close' }, names)).toMatchObject({
      tone: 'mid',
      title: 'Refused, but close',
    });
    expect(tradeBanner({ accepted: false, reason: 'refused', gap: 'far' }, names)).toMatchObject({
      tone: 'bad',
      title: 'Refused, far from it',
    });
  });

  it('names the team and the amount over the cap', () => {
    expect(
      invalidBanner({ reason: 'over_cap', teamId: 'TB', missing: 5_940_000 }, names).text
    ).toBe(
      'This trade puts the Buccaneers $5.94M over the $301.10M cap. Give more salary or ask for less, then send it.'
    );
  });

  it('names the position a team would lose', () => {
    expect(
      invalidBanner({ reason: 'roster_short', teamId: 'NO', lacking: ['K'], active: 51 }, names)
        .text
    ).toContain('The Saints would be left without a K.');
  });
});
