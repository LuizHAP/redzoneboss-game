import { describe, expect, it } from 'vitest';

import { tradePlayer, tradeRoster } from '../tradeTestPlayers';
import { rosterAfterTrade } from './rosterAfterTrade';

const count = (players: { status: string }[], status: string) =>
  players.filter((player) => player.status === status).length;

describe('rosterAfterTrade', () => {
  it('removes the given players and adds the received ones in their own squad', () => {
    const team = tradeRoster('t', 50, 10);
    const after = rosterAfterTrade(team, ['t-a5'], [tradePlayer('x1'), tradePlayer('x2')]);
    expect(count(after.players, 'active')).toBe(51);
    expect(after.players.some((player) => player.playerId === 't-a5')).toBe(false);
    expect(after.placements).toEqual([
      { playerId: 'x1', squad: 'active' },
      { playerId: 'x2', squad: 'active' },
    ]);
  });

  it('sends a received player to the practice squad when the active roster is full', () => {
    const after = rosterAfterTrade(tradeRoster('t', 53, 10), [], [tradePlayer('x1')]);
    expect(after.placements).toEqual([{ playerId: 'x1', squad: 'practice_squad' }]);
    expect(count(after.players, 'active')).toBe(53);
  });

  it('keeps a practice squad player there when it has room', () => {
    const after = rosterAfterTrade(
      tradeRoster('t', 50, 10),
      [],
      [tradePlayer('x1', { status: 'practice_squad' })]
    );
    expect(after.placements).toEqual([{ playerId: 'x1', squad: 'practice_squad' }]);
  });

  it('leaves him over the limit when both squads are full', () => {
    const after = rosterAfterTrade(tradeRoster('t', 53, 16), [], [tradePlayer('x1')]);
    expect(count(after.players, 'active')).toBe(54);
  });

  it('clears the starter flag and the pending renewal of a received player', () => {
    const after = rosterAfterTrade(
      [],
      [],
      [tradePlayer('x1', { isStarter: true, renewalSalary: 2_000_000 })]
    );
    expect(after.players[0]).toMatchObject({ isStarter: false, renewalSalary: null });
  });
});
