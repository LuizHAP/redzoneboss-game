import { describe, expect, it } from 'vitest';

import { kickoffUnits } from './kickoffUnits';
import { kickTestRoster } from './kickTestRoster';

describe('kickoffUnits', () => {
  const units = () => kickoffUnits(kickTestRoster('tb'), kickTestRoster('atl'));

  it('lines eleven distinct players up on each side, inside the field', () => {
    const { kicking, receiving } = units();
    expect(kicking).toHaveLength(11);
    expect(receiving).toHaveLength(11);
    const all = [...kicking, ...receiving];
    expect(new Set(all.map((p) => p.player.id)).size).toBe(22);
    expect(all.every((p) => p.x >= -10 && p.x <= 110 && p.y >= 0 && p.y <= 53.3)).toBe(true);
  });

  it('puts the kicker behind his 35 and the other ten at the receiving 40', () => {
    const { kicking } = units();
    const kicker = kicking.find((p) => p.role === 'k')!;
    expect(kicker.player.id).toBe('tb-k');
    expect(kicker.x).toBeLessThanOrEqual(35);
    expect(kicker.x).toBeGreaterThanOrEqual(30);
    const others = kicking.filter((p) => p.role !== 'k');
    expect(others).toHaveLength(10);
    expect(others.every((p) => p.x === 60)).toBe(true);
  });

  it('sets most of the return unit between its 30 and 35 and one or two returners deep', () => {
    const { receiving } = units();
    const setup = receiving.filter((p) => p.x >= 65 && p.x <= 70);
    expect(setup.length).toBeGreaterThanOrEqual(8);
    const deep = receiving.filter((p) => p.x >= 90);
    expect(deep.length).toBeGreaterThanOrEqual(1);
    expect(deep.length).toBeLessThanOrEqual(2);
    expect(receiving.find((p) => p.role === 'kr')?.player.id).toBe('atl-kr');
  });
});
