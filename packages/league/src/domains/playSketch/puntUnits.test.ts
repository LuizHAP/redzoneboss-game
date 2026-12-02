import { describe, expect, it } from 'vitest';

import { kickTestRoster } from './kickTestRoster';
import { puntUnits } from './puntUnits';

const inField = (x: number, y: number) => x >= -10 && x <= 110 && y >= 0 && y <= 53.3;

describe('puntUnits', () => {
  const units = (los: number) => puntUnits(los, kickTestRoster('tb'), kickTestRoster('atl'));

  it('lines eleven distinct players up on each side', () => {
    const { kicking, receiving } = units(40);
    expect(kicking).toHaveLength(11);
    expect(receiving).toHaveLength(11);
    const ids = [...kicking, ...receiving].map((p) => p.player.id);
    expect(new Set(ids).size).toBe(22);
  });

  it('has the long snapper on the line, the punter 13 yards behind and two gunners wide', () => {
    const { kicking } = units(40);
    expect(kicking.find((p) => p.role === 'ls')).toMatchObject({ x: 39.2 });
    expect(kicking.find((p) => p.role === 'ls')?.player.id).toBe('tb-ls');
    expect(kicking.find((p) => p.role === 'p')).toMatchObject({ x: 27 });
    expect(kicking.find((p) => p.role === 'p')?.player.id).toBe('tb-p');
    const gunners = kicking.filter((p) => p.role === 'gl' || p.role === 'gr');
    expect(gunners.every((p) => Math.abs(p.y - 26.65) >= 20)).toBe(true);
    expect(kicking.some((p) => p.role === 'pp')).toBe(true);
  });

  it('never puts the punter behind -5', () => {
    expect(units(4).kicking.find((p) => p.role === 'p')?.x).toBe(-5);
  });

  it('sets one returner deep and two men on the gunners', () => {
    const { receiving } = units(40);
    const returner = receiving.find((p) => p.role === 'pr')!;
    expect(returner.player.id).toBe('atl-pr');
    expect(receiving.filter((p) => p.x > returner.x)).toHaveLength(0);
    const jammers = receiving.filter((p) => p.role === 'j1' || p.role === 'j2');
    expect(jammers.every((p) => Math.abs(p.y - 26.65) >= 20)).toBe(true);
  });

  it('keeps every slot inside the field', () => {
    for (const los of [2, 40, 90]) {
      const { kicking, receiving } = units(los);
      expect([...kicking, ...receiving].every((p) => inField(p.x, p.y))).toBe(true);
    }
  });
});
