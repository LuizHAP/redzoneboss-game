import { createRandomGenerator } from '@endzone/engine/randomGenerator';
import { describe, expect, it } from 'vitest';

import { buildDraftOrder } from './buildDraftOrder';
import type { OrderTeam, PlayoffFinish } from './types';

function league(): OrderTeam[] {
  const finishes: (PlayoffFinish | null)[] = [
    ...Array<null>(18).fill(null),
    ...Array<PlayoffFinish>(6).fill('wild_card'),
    ...Array<PlayoffFinish>(4).fill('divisional'),
    ...Array<PlayoffFinish>(2).fill('conference'),
    'super_bowl',
    'champion',
  ];
  return finishes.map((finish, index) => ({
    teamId: `t${String(index).padStart(2, '0')}`,
    winPercentage: finish === null ? index / 40 : 0.5 + index / 100,
    strengthOfSchedule: 0.5,
    finish,
  }));
}

const build = (teams: OrderTeam[], seed = 1) => buildDraftOrder(teams, createRandomGenerator(seed));

describe('buildDraftOrder', () => {
  it('has 7 rounds of 32 picks numbered 1 to 224', () => {
    const order = build(league());
    expect(order).toHaveLength(224);
    expect(order.map((slot) => slot.overall)).toEqual(Array.from({ length: 224 }, (_, i) => i + 1));
    expect(order[31]).toMatchObject({ round: 1, pickInRound: 32 });
    expect(order[32]).toMatchObject({ round: 2, pickInRound: 1 });
  });

  it('puts the non-playoff teams first, worst record first, and the champion last', () => {
    const order = build(league());
    expect(order[0]!.teamId).toBe('t00');
    expect(order[17]!.teamId).toBe('t17');
    expect(order[18]!.teamId).toBe('t18');
    expect(order[30]!.teamId).toBe('t30');
    expect(order[31]!.teamId).toBe('t31');
  });

  it('repeats the round order in every round', () => {
    const order = build(league());
    const first = order.slice(0, 32).map((slot) => slot.teamId);
    for (let round = 1; round < 7; round++) {
      expect(order.slice(round * 32, round * 32 + 32).map((slot) => slot.teamId)).toEqual(first);
    }
  });

  it('breaks a record tie by the weaker schedule first', () => {
    const teams = league();
    teams[0] = { ...teams[0]!, winPercentage: 0, strengthOfSchedule: 0.6 };
    teams[1] = { ...teams[1]!, winPercentage: 0, strengthOfSchedule: 0.4 };
    const order = build(teams);
    expect(order[0]!.teamId).toBe('t01');
    expect(order[1]!.teamId).toBe('t00');
  });

  it('breaks a full tie by a draw that the same seed repeats', () => {
    const teams = league().map((team) => ({ ...team, winPercentage: 0.25 }));
    const a = build(teams, 5)
      .slice(0, 18)
      .map((slot) => slot.teamId);
    expect(
      build(teams, 5)
        .slice(0, 18)
        .map((slot) => slot.teamId)
    ).toEqual(a);
    expect(
      build(teams, 6)
        .slice(0, 18)
        .map((slot) => slot.teamId)
    ).not.toEqual(a);
  });
});
