import { describe, expect, it } from 'vitest';

import { kickTestRoster } from './kickTestRoster';
import { fillUnit } from './kickUnits';
import type { KickSlot } from './types';

const SLOTS: KickSlot[] = [
  { role: 'a', x: 40, y: 10, prefer: ['WR'] },
  { role: 'b', x: 40, y: 12, prefer: ['WR'] },
  { role: 'c', x: 40, y: 14, prefer: ['CB'] },
  { role: 'd', x: 40, y: 16, prefer: ['K'] },
  { role: 'e', x: 40, y: 18, prefer: ['TE'] },
  { role: 'f', x: 40, y: 20, prefer: ['TE'] },
  { role: 'g', x: 40, y: 22, prefer: ['OG'] },
  { role: 'h', x: 40, y: 24, prefer: ['OT'] },
  { role: 'i', x: 40, y: 26, prefer: ['DT'] },
  { role: 'j', x: 40, y: 28, prefer: ['DE'] },
  { role: 'k', x: 40, y: 30, prefer: ['LB'] },
];

describe('fillUnit', () => {
  it('fills eleven distinct players by position preference', () => {
    const placed = fillUnit(kickTestRoster('tb'), SLOTS, {});
    expect(placed).toHaveLength(11);
    expect(new Set(placed.map((p) => p.player.id)).size).toBe(11);
    expect(placed.find((p) => p.role === 'd')?.player.position).toBe('K');
    expect(placed.find((p) => p.role === 'g')?.player.position).toBe('OG');
  });

  it('keeps a fixed player in his slot and does not reuse him', () => {
    const roster = kickTestRoster('tb');
    const fixed = roster.players.find((p) => p.id === 'tb-ls')!;
    const placed = fillUnit(roster, SLOTS, { a: fixed });
    expect(placed.find((p) => p.role === 'a')?.player.id).toBe('tb-ls');
    expect(placed.filter((p) => p.player.id === 'tb-ls')).toHaveLength(1);
  });

  it('skips the injured', () => {
    const roster = kickTestRoster('tb');
    roster.players.forEach((p) => {
      if (p.position === 'TE') p.injury = { type: 'knee', severity: 'minor', gamesOut: 1 };
    });
    const placed = fillUnit(roster, SLOTS, {});
    expect(placed.some((p) => p.player.injury !== undefined)).toBe(false);
  });

  it('still fills eleven from a short roster', () => {
    const roster = kickTestRoster('tb');
    roster.players = roster.players.slice(0, 12);
    const placed = fillUnit(roster, SLOTS, {});
    expect(new Set(placed.map((p) => p.player.id)).size).toBe(11);
  });

  it('puts each player on his slot spot', () => {
    const placed = fillUnit(kickTestRoster('tb'), SLOTS, {});
    expect(placed.map((p) => [p.x, p.y])).toEqual(SLOTS.map((s) => [s.x, s.y]));
  });
});
