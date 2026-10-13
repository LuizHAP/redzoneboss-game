import { describe, expect, it } from 'vitest';

import { latestDepthCharts, mapPositions } from './positionMapping';
import type { CsvRow, RosterEntry, TeamDepthChart } from './types';

const entry = (id: string, source: CsvRow, team = 'KC'): RosterEntry => ({
  id,
  teamId: `team-${team.toLowerCase()}`,
  status: 'active',
  source: { team, gsis_id: id, ...source },
});

const chart = (baseDefense: '3-4' | '4-3', slots: [string, string, number][]): TeamDepthChart => ({
  baseDefense,
  slots: new Map(slots.map(([id, slot, rank]) => [id, { slot, rank }])),
});

function positions(entries: RosterEntry[], teamChart: TeamDepthChart): Record<string, string> {
  const mapped = mapPositions(entries, new Map([['KC', teamChart]]));
  return Object.fromEntries(mapped.map((player) => [player.id, player.position]));
}

describe('latestDepthCharts', () => {
  it('reads each team’s latest snapshot, its base defense and each player’s best slot', () => {
    const row = (
      dt: string,
      gsis_id: string,
      pos_grp: string,
      pos_abb: string,
      pos_rank: string
    ) => ({ dt, team: 'KC', gsis_id, pos_grp, pos_abb, pos_rank });
    const charts = latestDepthCharts([
      row('2026-10-01', 'a', 'Base 4-3 D', 'MLB', '1'),
      row('2026-10-12', 'a', 'Base 3-4 D', 'LILB', '2'),
      row('2026-10-12', 'b', '3WR 1TE', 'WR', '3'),
      row('2026-10-12', 'b', 'Special Teams', 'KR', '1'),
      row('2026-10-12', 'c', 'Special Teams', 'PR', '1'),
      row('2026-10-12', 'd', 'Base 3-4 D', 'NB', '1'),
      row('2026-10-12', 'd', 'Base 3-4 D', 'SS', '1'),
    ]);

    const kc = charts.get('KC');
    expect(kc?.baseDefense).toBe('3-4');
    expect(kc?.slots.get('a')).toEqual({ slot: 'LILB', rank: 2 });
    expect(kc?.slots.get('b')).toEqual({ slot: 'WR', rank: 3 });
    expect(kc?.slots.has('c')).toBe(false);
    expect(kc?.slots.get('d')).toEqual({ slot: 'SS', rank: 1 });
  });
});

describe('mapPositions', () => {
  it('keeps offense and specialist slots, and takes line sides from the depth chart', () => {
    const entries = [
      'QB',
      'RB',
      'FB',
      'WR',
      'TE',
      'LT',
      'LG',
      'C',
      'RG',
      'RT',
      'PK',
      'P',
      'LS',
    ].map((slot) => entry(slot, {}));
    const teamChart = chart(
      '4-3',
      entries.map((e) => [e.id, e.id, 1])
    );

    expect(Object.values(positions(entries, teamChart))).toEqual([
      'QB',
      'RB',
      'FB',
      'WR',
      'TE',
      'LT',
      'LG',
      'C',
      'RG',
      'RT',
      'K',
      'P',
      'LS',
    ]);
  });

  it('puts a 4-3 front on the game’s 4-3 positions', () => {
    const slots = ['LDE', 'RDE', 'LDT', 'RDT', 'NT', 'WLB', 'SLB', 'MLB', 'LCB', 'NB', 'FS', 'SS'];
    const entries = slots.map((slot) => entry(slot, {}));

    expect(
      positions(
        entries,
        chart(
          '4-3',
          slots.map((slot) => [slot, slot, 1])
        )
      )
    ).toEqual({
      LDE: 'DE',
      RDE: 'DE',
      LDT: 'DT',
      RDT: 'DT',
      NT: 'NT',
      WLB: 'OLB',
      SLB: 'OLB',
      MLB: 'MLB',
      LCB: 'CB',
      NB: 'CB',
      FS: 'FS',
      SS: 'SS',
    });
  });

  it('turns a 3-4 front’s edge rushers into DE and its ends into DT', () => {
    const slots = ['WLB', 'SLB', 'LDE', 'RDE', 'NT', 'LILB', 'RILB'];
    const entries = slots.map((slot) => entry(slot, {}));

    expect(
      positions(
        entries,
        chart(
          '3-4',
          slots.map((slot) => [slot, slot, 1])
        )
      )
    ).toEqual({
      WLB: 'DE',
      SLB: 'DE',
      LDE: 'DT',
      RDE: 'DT',
      NT: 'NT',
      LILB: 'MLB',
      RILB: 'OLB',
    });
  });

  it('keeps a safety who plays the nickel spot at safety', () => {
    const entries = [
      entry('safety', { depth_chart_position: 'SS' }),
      entry('corner', { depth_chart_position: 'CB' }),
    ];
    const teamChart = chart('3-4', [
      ['safety', 'NB', 1],
      ['corner', 'NB', 2],
    ]);

    expect(positions(entries, teamChart)).toEqual({ safety: 'SS', corner: 'CB' });
  });

  it('places players off the chart from the roster, by the team’s base defense', () => {
    const entries = [
      entry('edge', { depth_chart_position: 'OLB' }),
      entry('end', { depth_chart_position: 'DE' }),
      entry('inside', { depth_chart_position: 'ILB' }),
      entry('db', { depth_chart_position: '', position: 'DB' }),
    ];

    expect(positions(entries, chart('3-4', []))).toEqual({
      edge: 'DE',
      end: 'DT',
      inside: 'OLB',
      db: 'CB',
    });
    expect(positions(entries.slice(0, 2), chart('4-3', []))).toEqual({ edge: 'OLB', end: 'DE' });
  });

  it('gives tackles, guards and safeties off the chart the side with fewer players', () => {
    const entries = [
      entry('lt', {}),
      entry('t1', { depth_chart_position: 'T' }),
      entry('g1', { depth_chart_position: 'G' }),
      entry('g2', { depth_chart_position: 'G' }),
      entry('fs', {}),
      entry('s1', { depth_chart_position: 'S' }),
    ];
    const teamChart = chart('4-3', [
      ['lt', 'LT', 1],
      ['fs', 'FS', 1],
    ]);

    expect(positions(entries, teamChart)).toEqual({
      lt: 'LT',
      t1: 'RT',
      g1: 'LG',
      g2: 'RG',
      fs: 'FS',
      s1: 'SS',
    });
  });

  it('keeps the depth rank of charted players and none for the others', () => {
    const mapped = mapPositions(
      [entry('a', {}), entry('b', { depth_chart_position: 'WR' })],
      new Map([['KC', chart('4-3', [['a', 'WR', 2]])]])
    );

    expect(mapped.map((player) => player.depthRank)).toEqual([2, null]);
  });

  it('stops on a position it cannot place', () => {
    expect(() =>
      positions([entry('x', { depth_chart_position: 'XX', position: 'XX' })], chart('4-3', []))
    ).toThrow('x has no game position (XX)');
  });
});
