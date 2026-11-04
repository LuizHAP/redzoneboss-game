import { describe, expect, it } from 'vitest';

import { buildSignals, compositeScore, draftValue, type SignalSources } from './playerSignals';
import type { ContractRecord, GamePosition, MappedPlayer } from './types';

const player = (
  id: string,
  position: GamePosition,
  depthRank: number | null,
  source: Record<string, string> = {}
): MappedPlayer => ({
  id,
  teamId: 'team-kc',
  status: 'active',
  position,
  depthRank,
  source: { gsis_id: id, pfr_id: `${id}-pfr`, full_name: id, team: 'KC', ...source },
});

const contract = (gsisId: string, apyCapPct: number): ContractRecord => ({
  gsisId,
  isActive: true,
  yearSigned: 2025,
  years: 4,
  apy: 10,
  apyCapPct,
  capNumbers: new Map(),
});

const sources = (overrides: Partial<SignalSources> = {}): SignalSources => ({
  snaps: { current: new Map(), previous: new Map() },
  stats: { current: new Map(), previous: new Map() },
  contracts: new Map(),
  ...overrides,
});

describe('buildSignals', () => {
  it('values depth roles 1.0, 0.6 and 0.35, and anyone deeper or off the chart 0.15', () => {
    const players = [1, 2, 3, 4, null].map((rank, index) => player(`p${index}`, 'WR', rank));

    const signals = buildSignals(players, sources());

    expect(players.map((p) => signals.get(p.id)?.depth)).toEqual([1, 0.6, 0.35, 0.15, 0.15]);
  });

  it('reads the snap share of the player’s side, blending 2026 with 2025', () => {
    const share = (offense: number, defense: number, specialTeams: number) => ({
      offense,
      defense,
      specialTeams,
    });
    const signals = buildSignals(
      [player('qb', 'QB', 1), player('cb', 'CB', 1), player('k', 'K', 1, { pfr_id: '' })],
      sources({
        snaps: {
          current: new Map([
            ['qb-pfr', share(1, 0, 0)],
            ['cb-pfr', share(0, 0.5, 0.1)],
            ['k|KC', share(0, 0, 0.3)],
          ]),
          previous: new Map([['qb-pfr', share(0.5, 0, 0)]]),
        },
      })
    );

    expect(signals.get('qb')?.snaps).toBeCloseTo(0.8);
    expect(signals.get('cb')?.snaps).toBe(0.5);
    expect(signals.get('k')?.snaps).toBe(0.3);
  });

  it('ranks contract value and production within the game position', () => {
    const players = [player('a', 'DE', 1), player('b', 'DE', 2), player('c', 'CB', 1)];
    const signals = buildSignals(
      players,
      sources({
        contracts: new Map([
          ['a', contract('a', 0.12)],
          ['b', contract('b', 0.02)],
          ['c', contract('c', 0.01)],
        ]),
        stats: {
          current: new Map([
            ['a', { games: '5', def_sacks: '4', def_qb_hits: '8', def_tackles_for_loss: '5' }],
            ['b', { games: '5', def_sacks: '1', def_qb_hits: '2', def_tackles_for_loss: '1' }],
          ]),
          previous: new Map(),
        },
      })
    );

    expect(signals.get('a')).toMatchObject({ contract: 1, production: 1 });
    expect(signals.get('b')).toMatchObject({ contract: 0, production: 0 });
    expect(signals.get('c')).toMatchObject({ contract: 1, production: undefined });
  });

  it('values a player still on the deal he signed entering the league by his draft slot', () => {
    const signals = buildSignals(
      [
        player('rookie-deal', 'WR', 1, { entry_year: '2023', draft_number: '1' }),
        player('extended', 'WR', 1, { entry_year: '2020' }),
        player('cheap', 'WR', 1, { entry_year: '2019' }),
      ],
      sources({
        contracts: new Map([
          ['rookie-deal', { ...contract('rookie-deal', 0.005), yearSigned: 2023 }],
          ['extended', { ...contract('extended', 0.1), yearSigned: 2024 }],
          ['cheap', { ...contract('cheap', 0.01), yearSigned: 2025 }],
        ]),
      })
    );

    expect(signals.get('rookie-deal')?.contract).toBe(1);
    expect(signals.get('extended')?.contract).toBe(1);
    expect(signals.get('cheap')?.contract).toBe(0);
  });
});

describe('draftValue', () => {
  it('runs from 1 for the first pick to 0.1 for the last, and 0 for undrafted players', () => {
    expect(draftValue('1')).toBe(1);
    expect(draftValue('257')).toBeCloseTo(0.1);
    expect(draftValue('')).toBe(0);
    expect(draftValue('32')).toBeGreaterThan(draftValue('100'));
  });
});

describe('compositeScore', () => {
  it('weighs a veteran’s depth, snaps, contract and production', () => {
    expect(
      compositeScore({ depth: 1, snaps: 1, contract: 0, production: 0, draft: 1 }, 6)
    ).toBeCloseTo(0.55);
  });

  it('weighs a young player’s draft slot instead of his rookie contract', () => {
    expect(
      compositeScore({ depth: 1, snaps: 1, contract: 0, production: 0, draft: 1 }, 0)
    ).toBeCloseTo(0.9);
  });

  it('spreads the weight over the signals a player has', () => {
    expect(compositeScore({ depth: 0.6 }, 8)).toBeCloseTo(0.6);
  });
});
