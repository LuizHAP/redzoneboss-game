import { describe, expect, it } from 'vitest';

import { kickCast, kickPlayer } from './kickPlayers';
import { kickTestRoster } from './kickTestRoster';

describe('kickPlayer', () => {
  it('takes the starter when his id is in the roster', () => {
    const roster = kickTestRoster('tb');
    expect(kickPlayer(roster, 'ls')?.id).toBe('tb-ls');
    expect(kickPlayer(roster, 'kr')?.id).toBe('tb-kr');
    expect(kickPlayer(roster, 'pr')?.id).toBe('tb-pr');
    expect(kickPlayer(roster, 'k')?.id).toBe('tb-k');
    expect(kickPlayer(roster, 'p')?.id).toBe('tb-p');
  });

  it.each([
    ['ls', 'tb-ls'],
    ['kr', 'tb-kr'],
    ['pr', 'tb-pr'],
    ['k', 'tb-k'],
    ['p', 'tb-p'],
  ] as const)('a missing %s takes the best fitting player', (role, removed) => {
    const roster = kickTestRoster('tb');
    roster.players = roster.players.filter((p) => p.id !== removed);
    const picked = kickPlayer(roster, role);
    const fits = {
      ls: ['C', 'OG', 'TE'],
      kr: ['WR', 'CB', 'RB', 'S'],
      pr: ['WR', 'CB', 'RB', 'S'],
      k: ['K', 'P'],
      p: ['P', 'K'],
    }[role];
    expect(picked).toBeDefined();
    expect(picked!.id).not.toBe(removed);
    expect(fits).toContain(picked!.position);
  });

  it('picks the highest rating, then the lowest id', () => {
    const roster = kickTestRoster('tb');
    roster.players = roster.players.filter((p) => p.id !== 'tb-kr');
    const wrs = roster.players.filter((p) => p.position === 'WR');
    const top = Math.max(...wrs.map((p) => p.overallRating));
    const expected = wrs
      .filter((p) => p.overallRating === top)
      .map((p) => p.id)
      .sort()[0];
    expect(kickPlayer(roster, 'kr')?.id).toBe(expected);
  });

  it('never picks an injured player as a fill-in', () => {
    const roster = kickTestRoster('tb');
    roster.players = roster.players.filter((p) => p.id !== 'tb-kr');
    const best = roster.players
      .filter((p) => p.position === 'WR')
      .sort((a, b) => b.overallRating - a.overallRating)[0]!;
    best.injury = { type: 'ankle', severity: 'minor', gamesOut: 1 };
    expect(kickPlayer(roster, 'kr')?.id).not.toBe(best.id);
  });

  it('places a credited id that is not the starter in his role', () => {
    const roster = kickTestRoster('tb');
    expect(kickPlayer(roster, 'p', 'tb-k')?.id).toBe('tb-k');
  });
});

describe('kickCast', () => {
  it('has the punter hold for the kicker', () => {
    const cast = kickCast(kickTestRoster('tb'));
    expect(cast.holder.id).toBe('tb-p');
    expect(cast.kicker.id).toBe('tb-k');
    expect(cast.snapper.id).toBe('tb-ls');
  });

  it('never holds with the kicker himself', () => {
    const cast = kickCast(kickTestRoster('tb'), 'tb-p');
    expect(cast.kicker.id).toBe('tb-p');
    expect(cast.holder.id).not.toBe('tb-p');
  });
});
