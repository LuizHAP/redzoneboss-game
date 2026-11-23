import { describe, expect, it } from 'vitest';

import { placePlayers } from './fieldStarters';
import { defenseSlots, offenseSlots } from './formations';
import { sketchTestRoster } from './sketchTestRoster';

describe('placePlayers', () => {
  it('puts the starters in their slots on the line of scrimmage', () => {
    const placed = placePlayers(sketchTestRoster('tb'), offenseSlots('shotgun'), 40, []);
    expect(placed).toHaveLength(11);
    expect(placed.find((p) => p.slot.role === 'qb')).toMatchObject({
      player: { id: 'tb-qb' },
      x: 35,
    });
    expect(new Set(placed.map((p) => p.player.id)).size).toBe(11);
  });

  it('replaces a missing starter with the best player at a fitting position', () => {
    const roster = sketchTestRoster('atl');
    delete roster.starters.defense.olb2;
    roster.players = roster.players.filter((p) => p.id !== 'atl-olb2');
    const placed = placePlayers(roster, defenseSlots('base'), 40, []);
    expect(placed.find((p) => p.slot.role === 'olb2')?.player.id).toBe('atl-lb4');
  });

  it('fills a nickel back from the corners left', () => {
    const placed = placePlayers(sketchTestRoster('atl'), defenseSlots('nickel'), 40, []);
    expect(placed.find((p) => p.slot.role === 'nb')?.player.id).toBe('atl-cb3');
  });

  it('puts a credited backup on the field in a starter place at his position', () => {
    const placed = placePlayers(sketchTestRoster('tb'), offenseSlots('singleback'), 40, ['tb-wr4']);
    const ids = placed.map((p) => p.player.id);
    expect(ids).toContain('tb-wr4');
    expect(new Set(ids).size).toBe(11);
  });
});

describe('placePlayers at the goal line', () => {
  it('lines every defender up at least a yard short of the end line', () => {
    const placed = placePlayers(sketchTestRoster('atl'), defenseSlots('nickel'), 97, []);
    expect(Math.max(...placed.map((p) => p.x))).toBeLessThanOrEqual(109);
    expect(placed.every((p) => p.x > 97)).toBe(true);
  });

  it('keeps the open-field depth away from the goal line', () => {
    const placed = placePlayers(sketchTestRoster('atl'), defenseSlots('nickel'), 50, []);
    expect(placed.find((p) => p.slot.role === 'fs')?.x).toBe(63);
  });
});
