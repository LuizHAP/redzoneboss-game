import { describe, expect, it } from 'vitest';

import { demoSituationSchema } from './demoSituationSchema';
import { toSituation } from '../backgroundGameSimulation/liveGameStore/situation';
import { createWorker } from '../backgroundGameSimulation/workerUtils';

const base = () => ({ ...toSituation(createWorker('demo-x', 'a', 'b', 's', 1)) });
const accepts = (changes: Record<string, unknown>) =>
  demoSituationSchema.safeParse({ ...base(), ...changes }).success;
const stats = (changes: Record<string, number>) => ({ ...base().homeStats, ...changes });

describe('demoSituationSchema', () => {
  it('accepts the situation of a game that has not kicked off', () => {
    expect(demoSituationSchema.safeParse(base()).success).toBe(true);
  });

  it.each([
    ['quarter', { quarter: 2 }],
    ['overtime', { isOvertime: true }],
    ['overtime number', { overtimeNumber: 1 }],
    ['home overtime possession', { homeTeamHasPossessedInOT: true }],
    ['clock above the quarter', { timeRemaining: 901 }],
    ['clock below zero', { timeRemaining: -1 }],
    ['fractional clock', { timeRemaining: 10.5 }],
    ['down 5', { down: 5 }],
    ['down 0', { down: 0 }],
    ['distance 0', { distance: 0 }],
    ['yard line 101', { yardLine: 101 }],
    ['play count 121', { playCount: 121 }],
    ['score 201', { homeScore: 201 }],
    ['six quarter scores', { homeByQuarter: [0, 0, 0, 0, 0, 0] }],
    ['four timeouts', { awayTimeouts: 4 }],
    ['long description', { lastPlayDescription: 'x'.repeat(601) }],
    ['9 KB highlight', { lastHighlight: { text: 'x'.repeat(9 * 1024) } }],
    ['9 KB modifiers', { modifiers: { text: 'x'.repeat(9 * 1024) } }],
    [
      '121 players with stats',
      { playersWithStats: Array.from({ length: 121 }, (_, i) => `p${i}`) },
    ],
    ['65-character player id', { playersWithStats: ['x'.repeat(65)] }],
    ['huge team stat', { homeStats: stats({ totalYards: 100001 }) }],
    ['team stat below -100000', { awayStats: stats({ passingYards: -100001 }) }],
  ])('refuses %s', (_name, changes) => {
    expect(accepts(changes)).toBe(false);
  });

  it.each([
    ['clock at 900', { timeRemaining: 900 }],
    ['clock at 0', { timeRemaining: 0 }],
    ['down 4', { down: 4 }],
    ['yard line 100', { yardLine: 100 }],
    ['play count 120', { playCount: 120 }],
    ['an 8 KB highlight', { lastHighlight: { text: 'x'.repeat(8000) } }],
    [
      '120 players with stats',
      { playersWithStats: Array.from({ length: 120 }, (_, i) => `p${i}`) },
    ],
    ['negative team yards', { homeStats: stats({ passingYards: -7 }) }],
    ['a completed game', { isCompleted: true }],
  ])('accepts %s', (_name, changes) => {
    expect(accepts(changes)).toBe(true);
  });

  it('drops the overtime state, the injuries and the seed variation', () => {
    const parsed = demoSituationSchema.parse({
      ...base(),
      overtimeState: { isOver: false },
      injuries: [],
      seedVariation: 3,
    });

    expect(parsed).not.toHaveProperty('overtimeState');
    expect(parsed).not.toHaveProperty('injuries');
    expect(parsed).not.toHaveProperty('seedVariation');
  });
});
