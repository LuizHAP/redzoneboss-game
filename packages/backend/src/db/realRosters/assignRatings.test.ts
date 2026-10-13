import { describe, expect, it } from 'vitest';

import { assignRatings } from './assignRatings';
import type { GamePosition, MappedPlayer, PlayerStatus } from './types';

const player = (
  id: string,
  position: GamePosition,
  depthRank: number | null,
  status: PlayerStatus = 'active',
  teamId = 'team-kc'
): MappedPlayer => ({ id, teamId, status, position, depthRank, source: {} });

const ratingsOf = (players: { id: string; overallRating: number }[]) =>
  Object.fromEntries(players.map((p) => [p.id, p.overallRating]));

describe('assignRatings', () => {
  it('gives the best players at a position the generated ratings, best score first', () => {
    const players = [player('a', 'QB', null), player('b', 'QB', null, 'active', 'team-buf')];
    const scores = new Map([
      ['a', 0.2],
      ['b', 0.9],
    ]);

    const rated = assignRatings(players, scores, new Map([['QB', [89, 75]]]));

    expect(ratingsOf(rated)).toEqual({ b: 89, a: 75 });
  });

  it('drops the players beyond the generated count from one below its minimum to 45', () => {
    const players = ['a', 'b', 'c', 'd'].map((id) =>
      player(id, 'P', null, 'practice_squad', `team-${id}`)
    );
    const scores = new Map([
      ['a', 0.9],
      ['b', 0.7],
      ['c', 0.5],
      ['d', 0.1],
    ]);

    const rated = assignRatings(players, scores, new Map([['P', [80]]]));

    expect(ratingsOf(rated)).toEqual({ a: 80, b: 79, c: 62, d: 45 });
  });

  it('hands a team’s depth-chart starter its group’s best rating, by swapping only', () => {
    const players = [
      player('starter', 'QB', 1),
      player('backup', 'QB', 2),
      player('injured', 'QB', null, 'injured_reserve'),
    ];
    const scores = new Map([
      ['starter', 0.5],
      ['backup', 0.6],
      ['injured', 0.9],
    ]);

    const rated = assignRatings(players, scores, new Map([['QB', [88, 80, 70]]]));

    expect(ratingsOf(rated)).toEqual({ injured: 88, starter: 80, backup: 70 });
  });

  it('marks the starters and the depth order of active players only', () => {
    const players = [
      player('rb1', 'RB', 1),
      player('fb', 'FB', 1),
      player('rb2', 'RB', 2),
      player('ps', 'RB', null, 'practice_squad'),
    ];
    const scores = new Map([
      ['rb1', 0.9],
      ['fb', 0.5],
      ['rb2', 0.4],
      ['ps', 0.1],
    ]);

    const rated = assignRatings(
      players,
      scores,
      new Map([
        ['RB', [85, 75, 70]],
        ['FB', [78]],
      ])
    );

    expect(
      Object.fromEntries(rated.map((p) => [p.id, [p.isStarter, p.depthChartPosition]]))
    ).toEqual({
      rb1: [true, 1],
      fb: [true, 2],
      rb2: [false, 3],
      ps: [false, null],
    });
  });
});
