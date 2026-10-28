import { describe, it, expect } from 'vitest';

import { lineupStrength } from './lineupStrength';
import type { LineupPlayer } from './types';

let nextId = 0;
function player(position: string, overallRating: number, isStarter = false): LineupPlayer {
  nextId += 1;
  return { id: `p${nextId}`, position, overallRating, isStarter };
}

const STARTING_LINEUP: Array<[string, number]> = [
  ['QB', 80],
  ['RB', 70],
  ['TE', 70],
  ['LT', 70],
  ['LG', 70],
  ['C', 70],
  ['RG', 70],
  ['RT', 70],
  ['DE', 70],
  ['DE', 70],
  ['DT', 70],
  ['DT', 70],
  ['OLB', 70],
  ['OLB', 70],
  ['MLB', 70],
  ['CB', 70],
  ['CB', 70],
  ['FS', 70],
  ['SS', 70],
  ['K', 70],
  ['P', 70],
  ['LS', 70],
];

describe('lineupStrength', () => {
  it('averages the players marked as starters when the team has any', () => {
    const roster = [player('QB', 90, true), player('WR', 81, true), player('RB', 40, false)];

    expect(lineupStrength(roster)).toBe(86);
  });

  it('averages the starters the game picks when none is marked, counting a repeated one once', () => {
    // Two WRs: the game picks the 90 as WR1 and again as WR3. The backup QB never starts.
    const roster = [
      ...STARTING_LINEUP.map(([position, rating]) => player(position, rating)),
      player('WR', 90),
      player('WR', 50),
      player('QB', 10),
    ];

    const sum = 80 + 21 * 70 + 90 + 50;
    expect(lineupStrength(roster)).toBe(Math.round(sum / 24));
  });

  it('counts all three receivers when the team has three', () => {
    const roster = [
      ...STARTING_LINEUP.map(([position, rating]) => player(position, rating)),
      player('WR', 90),
      player('WR', 80),
      player('WR', 30),
    ];

    const sum = 80 + 21 * 70 + 90 + 80 + 30;
    expect(lineupStrength(roster)).toBe(Math.round(sum / 25));
  });

  it('rounds the mean to an integer', () => {
    const roster = [player('QB', 70, true), player('RB', 71, true)];

    expect(lineupStrength(roster)).toBe(71);
  });

  it('is 0 for an empty roster', () => {
    expect(lineupStrength([])).toBe(0);
  });
});
