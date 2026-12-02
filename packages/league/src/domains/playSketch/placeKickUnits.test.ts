import { describe, expect, it } from 'vitest';

import { kickTestRoster } from './kickTestRoster';
import { placeKickUnits } from './placeKickUnits';

describe('placeKickUnits', () => {
  const units = (los: number) =>
    placeKickUnits(los, kickTestRoster('tb'), kickTestRoster('atl'), undefined);

  it('lines eleven distinct players up on each side', () => {
    const { kicking, receiving } = units(80);
    expect(kicking).toHaveLength(11);
    expect(receiving).toHaveLength(11);
    expect(new Set([...kicking, ...receiving].map((p) => p.player.id)).size).toBe(22);
  });

  it('has the snapper, the punter holding 7 yards back and the kicker beside him', () => {
    const { kicking } = units(80);
    expect(kicking.find((p) => p.role === 'ls')?.player.id).toBe('tb-ls');
    const holder = kicking.find((p) => p.role === 'h')!;
    expect(holder.player.id).toBe('tb-p');
    expect(holder.x).toBe(73);
    expect(kicking.find((p) => p.role === 'k')?.player.id).toBe('tb-k');
  });

  it('puts the protection on the line against the block unit', () => {
    const { kicking, receiving } = units(80);
    const line = kicking.filter((p) => ['ls', 'lg', 'rg', 'lt', 'rt'].includes(p.role));
    expect(line.every((p) => p.x < 80)).toBe(true);
    expect(receiving.filter((p) => p.x > 80).length).toBe(11);
  });

  it('snaps an extra point from 85 and holds at 78', () => {
    const { kicking } = units(85);
    expect(kicking.find((p) => p.role === 'h')?.x).toBe(78);
  });

  it('takes the credited kicker, not the starter', () => {
    const { kicking } = placeKickUnits(80, kickTestRoster('tb'), kickTestRoster('atl'), 'tb-x3');
    expect(kicking.find((p) => p.role === 'k')?.player.id).toBe('tb-x3');
  });
});
