import { describe, expect, it } from 'vitest';

import { chooseAlignment, chooseFormation, defenseSlots, offenseSlots } from './formations';

const fixed = (value: number) => ({ next: () => value });

describe('chooseFormation', () => {
  it('lines a sneak up under center and a screen in the shotgun', () => {
    expect(chooseFormation('qb_sneak', 3, 1, fixed(0.9))).toBe('under_center');
    expect(chooseFormation('screen', 1, 10, fixed(0.9))).toBe('shotgun');
  });

  it('passes from the shotgun on third down and long yardage', () => {
    expect(chooseFormation('pass', 3, 3, fixed(0.95))).toBe('shotgun');
    expect(chooseFormation('pass', 2, 9, fixed(0.95))).toBe('shotgun');
    expect(chooseFormation('pass', 1, 5, fixed(0.95))).toBe('singleback');
  });

  it('runs from the I in short yardage', () => {
    expect(chooseFormation('run', 3, 1, fixed(0.1))).toBe('i_form');
    expect(chooseFormation('run', 1, 10, fixed(0.1))).toBe('singleback');
  });
});

describe('the line-ups', () => {
  it.each(['shotgun', 'singleback', 'i_form', 'under_center'] as const)(
    'puts eleven on offense behind the line in the %s',
    (formation) => {
      const slots = offenseSlots(formation);
      expect(slots).toHaveLength(11);
      expect(new Set(slots.map((s) => s.role)).size).toBe(11);
      expect(slots.every((s) => s.dx < 0 && Math.abs(s.dy) < 26)).toBe(true);
    }
  );

  it('answers three receivers with a nickel back and two backs with a third linebacker', () => {
    expect(chooseAlignment('shotgun')).toBe('nickel');
    expect(chooseAlignment('i_form')).toBe('base');
    const nickel = defenseSlots('nickel');
    const base = defenseSlots('base');
    expect(nickel).toHaveLength(11);
    expect(base).toHaveLength(11);
    expect(nickel.some((s) => s.role === 'nb')).toBe(true);
    expect(base.some((s) => s.role === 'olb2')).toBe(true);
    expect([...nickel, ...base].every((s) => s.dx > 0)).toBe(true);
  });
});
