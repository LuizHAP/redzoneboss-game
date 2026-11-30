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

describe('lineupStrength with injuries', () => {
  function team(): LineupPlayer[] {
    return [
      ...STARTING_LINEUP.map(([position, rating]) =>
        player(position, position === 'QB' ? 99 : rating, true)
      ),
      player('QB', 40),
    ];
  }
  const withStarterHurt = (roster: LineupPlayer[]) =>
    roster.map((p) => (p.position === 'QB' && p.isStarter ? { ...p, injured: true } : p));

  it('is as before when nobody is hurt', () => {
    expect(lineupStrength(team())).toBe(
      lineupStrength(team().map((p) => ({ ...p, injured: false })))
    );
  });

  it('chooses the starters again with the backup when a marked starting QB is hurt', () => {
    const roster = team();

    const healthy = lineupStrength(roster);
    const hurt = lineupStrength(withStarterHurt(roster));

    expect(healthy).toBe(Math.round((70 * 21 + 99) / 22));
    expect(hurt).toBe(Math.round((70 * 21 + 40) / 22));
  });

  it('never counts a hurt player, marked or not', () => {
    const roster = [player('QB', 90, true), player('WR', 80, true), player('WR', 99, false)];
    const hurt = roster.map((p) => (p.overallRating === 99 ? { ...p, injured: true } : p));

    expect(lineupStrength(hurt)).toBe(lineupStrength(roster.slice(0, 2)));
  });
});
