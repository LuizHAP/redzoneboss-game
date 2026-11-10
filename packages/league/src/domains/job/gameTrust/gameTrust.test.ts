import { describe, expect, it } from 'vitest';

import { gameTrust } from './gameTrust';
import type { GameTrustInput } from './types';

const game = (over: Partial<GameTrustInput> = {}): GameTrustInput => ({
  pointsFor: 24,
  pointsAgainst: 17,
  home: true,
  ownRank: 16,
  opponentRank: 16,
  winsBefore: 0,
  gamesBefore: 0,
  expectedWinRate: 0.5,
  streakBefore: 0,
  ...over,
});

describe('gameTrust', () => {
  it('raises the three values after a win and lowers them after a loss', () => {
    const win = gameTrust(game()).deltas;
    const loss = gameTrust(game({ pointsFor: 10, pointsAgainst: 24 })).deltas;

    expect(win.owner).toBeGreaterThan(0);
    expect(win.fans).toBeGreaterThan(0);
    expect(loss.owner).toBeLessThan(0);
    expect(loss.fans).toBeLessThan(0);
    expect(loss.lockerRoom).toBeLessThan(0);
  });

  it('never lowers a value on a win nor raises one on a loss, in any combination', () => {
    for (const ownRank of [1, 16, 32]) {
      for (const opponentRank of [1, 16, 32]) {
        for (const home of [true, false]) {
          for (const [pf, pa] of [
            [21, 20],
            [45, 3],
            [17, 20],
            [3, 40],
          ] as const) {
            const { deltas } = gameTrust(
              game({
                ownRank,
                opponentRank,
                home,
                pointsFor: pf,
                pointsAgainst: pa,
                winsBefore: 5,
                gamesBefore: 8,
                expectedWinRate: 0.3,
              })
            );
            const values = [deltas.owner, deltas.fans, deltas.lockerRoom];
            if (pf > pa) expect(Math.min(...values)).toBeGreaterThanOrEqual(0);
            else expect(Math.max(...values)).toBeLessThanOrEqual(0);
          }
        }
      }
    }
  });

  it('does not lower the owner after a win even when the team is far behind its goal', () => {
    const { deltas } = gameTrust(
      game({
        pointsFor: 21,
        pointsAgainst: 20,
        ownRank: 1,
        opponentRank: 32,
        home: false,
        winsBefore: 0,
        gamesBefore: 8,
        expectedWinRate: 0.8,
      })
    );

    expect(deltas.owner).toBe(0);
  });

  it('costs more to lose to a weaker team than to a stronger one', () => {
    const weaker = gameTrust(game({ pointsFor: 10, pointsAgainst: 20, opponentRank: 30 })).deltas;
    const stronger = gameTrust(game({ pointsFor: 10, pointsAgainst: 20, opponentRank: 2 })).deltas;

    expect(weaker.owner).toBeLessThan(stronger.owner);
  });

  it('rewards a win over a stronger team more than over a weaker one', () => {
    const stronger = gameTrust(game({ opponentRank: 2, home: false })).deltas;
    const weaker = gameTrust(game({ opponentRank: 30, home: false })).deltas;

    expect(stronger.owner).toBeGreaterThan(weaker.owner);
  });

  it('lifts the locker room more for a big win than for a one-point win', () => {
    const big = gameTrust(game({ pointsFor: 38, pointsAgainst: 10 })).deltas.lockerRoom;
    const close = gameTrust(game({ pointsFor: 21, pointsAgainst: 20 })).deltas.lockerRoom;

    expect(big).toBeGreaterThan(close);
    expect(close).toBeLessThanOrEqual(1);
  });

  it('moves no value by more than one on a tie', () => {
    const { deltas } = gameTrust(game({ pointsFor: 20, pointsAgainst: 20 }));

    for (const value of Object.values(deltas)) expect(Math.abs(value)).toBeLessThanOrEqual(1);
  });

  it('keeps a game inside a plausible band (no game moves a value by more than 15)', () => {
    for (const [pf, pa] of [
      [70, 0],
      [0, 70],
    ] as const) {
      const { deltas } = gameTrust(
        game({ pointsFor: pf, pointsAgainst: pa, ownRank: 1, opponentRank: 32 })
      );
      for (const value of Object.values(deltas)) expect(Math.abs(value)).toBeLessThanOrEqual(15);
    }
  });

  it('names the biggest reasons, largest first, never with a zero delta', () => {
    const { factors } = gameTrust(game({ pointsFor: 6, pointsAgainst: 34, opponentRank: 30 }));

    expect(factors.length).toBeGreaterThan(0);
    expect(factors.map((f) => Math.abs(f.delta))).toEqual(
      [...factors.map((f) => Math.abs(f.delta))].sort((a, b) => b - a)
    );
    expect(factors.every((f) => f.delta !== 0)).toBe(true);
    expect(factors.map((f) => f.code)).toContain('blowout_loss');
  });

  it('tracks the streak: a third loss in a row weighs on the locker room', () => {
    const third = gameTrust(game({ pointsFor: 13, pointsAgainst: 20, streakBefore: -2 }));
    const first = gameTrust(game({ pointsFor: 13, pointsAgainst: 20, streakBefore: 0 }));

    expect(third.streakAfter).toBe(-3);
    expect(third.deltas.lockerRoom).toBeLessThan(first.deltas.lockerRoom);
  });
});
