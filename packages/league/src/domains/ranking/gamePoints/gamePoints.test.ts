import { describe, expect, it } from 'vitest';

import { gamePoints } from './gamePoints';

const game = (over: Partial<Parameters<typeof gamePoints>[0]> = {}) =>
  gamePoints({
    pointsFor: 24,
    pointsAgainst: 17,
    ownRating: 70,
    opponentRating: 70,
    playoff: false,
    ...over,
  });

describe('gamePoints', () => {
  it('gives a win against an equal team the base and no bonus', () => {
    expect(game()).toMatchObject({ base: 10, bonus: 0, multiplier: 1, points: 10 });
  });

  it('gives a tie half of a win and a loss nothing', () => {
    expect(game({ pointsFor: 20, pointsAgainst: 20 }).points).toBe(5);
    expect(game({ pointsFor: 10, pointsAgainst: 20 }).points).toBe(0);
  });

  it('adds a bonus for each rating point of a stronger opponent, up to the cap', () => {
    expect(game({ opponentRating: 74 }).bonus).toBe(4);
    expect(game({ opponentRating: 80 }).bonus).toBe(10);
    expect(game({ opponentRating: 99 }).bonus).toBe(10);
    expect(game({ opponentRating: 99 }).points).toBe(20);
  });

  it('never gives a bonus for beating a weaker team', () => {
    expect(game({ opponentRating: 50 })).toMatchObject({ bonus: 0, points: 10, ratingGap: -20 });
  });

  it('gives a tie against a stronger team a smaller bonus, capped at 5', () => {
    expect(game({ pointsFor: 20, pointsAgainst: 20, opponentRating: 73 }).bonus).toBe(3);
    expect(game({ pointsFor: 20, pointsAgainst: 20, opponentRating: 99 }).bonus).toBe(5);
  });

  it('gives a loss no bonus, however strong the opponent', () => {
    expect(game({ pointsFor: 3, pointsAgainst: 40, opponentRating: 99 })).toMatchObject({
      bonus: 0,
      points: 0,
    });
  });

  it('doubles a playoff game, bonus included', () => {
    const regular = game({ opponentRating: 76 });
    const playoff = game({ opponentRating: 76, playoff: true });

    expect(playoff.multiplier).toBe(2);
    expect(playoff.points).toBe(regular.points * 2);
  });

  it('lets a win with a weaker roster out-score a win with a stronger one against the same rival', () => {
    expect(game({ ownRating: 60, opponentRating: 75 }).points).toBeGreaterThan(
      game({ ownRating: 80, opponentRating: 75 }).points
    );
  });
});
