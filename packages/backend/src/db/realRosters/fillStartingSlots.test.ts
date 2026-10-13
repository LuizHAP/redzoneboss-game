import { describe, expect, it } from 'vitest';

import { fillStartingSlots } from './fillStartingSlots';
import type { GamePosition, MappedPlayer } from './types';

const FULL_TEAM: [GamePosition, number][] = [
  ['QB', 2],
  ['RB', 2],
  ['WR', 4],
  ['TE', 2],
  ['LT', 1],
  ['LG', 2],
  ['C', 1],
  ['RG', 1],
  ['RT', 1],
  ['DE', 3],
  ['DT', 2],
  ['OLB', 2],
  ['MLB', 1],
  ['CB', 3],
  ['FS', 1],
  ['SS', 1],
  ['K', 1],
  ['P', 1],
  ['LS', 1],
];

function team(without: GamePosition[] = [], teamId = 'team-kc'): MappedPlayer[] {
  return FULL_TEAM.flatMap(([position, count]) =>
    Array.from({ length: without.includes(position) ? 0 : count }, (_, index) => ({
      id: `${teamId}-${position}-${index + 1}`,
      teamId,
      status: 'active' as const,
      source: {},
      position,
      depthRank: index + 1,
    }))
  );
}

describe('fillStartingSlots', () => {
  it('leaves a team with every slot filled as it is', () => {
    const players = team();

    const result = fillStartingSlots(players);

    expect(result.borrows).toEqual([]);
    expect(result.players.map((player) => player.position)).toEqual(
      players.map((player) => player.position)
    );
  });

  it('moves the best spare guard to center when a team has no active center', () => {
    const result = fillStartingSlots(team(['C']));

    expect(result.borrows).toEqual([
      { teamId: 'team-kc', playerId: 'team-kc-LG-2', from: 'LG', to: 'C' },
    ]);
    expect(result.players.find((player) => player.id === 'team-kc-LG-2')).toMatchObject({
      position: 'C',
      depthRank: null,
    });
  });

  it('lets the safeties fill each other', () => {
    const players = [
      ...team(['FS', 'SS']),
      { ...team()[0]!, id: 'ss-1', position: 'SS' as const, depthRank: 1 },
      { ...team()[0]!, id: 'ss-2', position: 'SS' as const, depthRank: 2 },
    ];

    expect(fillStartingSlots(players).borrows).toEqual([
      { teamId: 'team-kc', playerId: 'ss-2', from: 'SS', to: 'FS' },
    ]);
  });

  it('never counts injured or practice squad players as starters', () => {
    const players = team(['LS']);
    players.push({ ...players[0]!, id: 'ls-ir', position: 'LS', status: 'injured_reserve' });

    expect(() => fillStartingSlots(players)).toThrow('team-kc has no active player for LS');
  });
});
