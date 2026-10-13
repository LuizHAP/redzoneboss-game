import { describe, expect, it } from 'vitest';

import { currentRoster } from './currentRoster';

const row = (overrides: Record<string, string>) => ({
  team: 'KC',
  week: '5',
  status: 'ACT',
  gsis_id: '00-0000001',
  espn_id: '1',
  ...overrides,
});

describe('currentRoster', () => {
  it('keeps the players of each team’s latest week, including a team a week behind on bye', () => {
    const roster = currentRoster([
      row({ gsis_id: 'a', week: '5' }),
      row({ gsis_id: 'b', week: '4' }),
      row({ gsis_id: 'c', team: 'BUF', week: '4' }),
    ]);

    expect(roster.map((player) => [player.id, player.teamId])).toEqual([
      ['a', 'team-kc'],
      ['c', 'team-buf'],
    ]);
  });

  it('maps each status the game knows and drops players who left', () => {
    const roster = currentRoster(
      ['ACT', 'INA', 'RES', 'DEV', 'EXE', 'CUT', 'RET', 'TRD', 'TRT'].map((status, index) =>
        row({ gsis_id: `p${index}`, status })
      )
    );

    expect(roster.map((player) => player.status)).toEqual([
      'active',
      'active',
      'injured_reserve',
      'practice_squad',
      'inactive',
    ]);
  });

  it('names a player without a gsis id by his ESPN id', () => {
    expect(currentRoster([row({ gsis_id: '', espn_id: '4242' })])[0]?.id).toBe('espn-4242');
  });
});
