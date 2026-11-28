import { describe, expect, it } from 'vitest';

import { targetReached, targetRefusal } from './targetReached';
import type { CareerPosition } from '../types';

function at(stage: CareerPosition['stage'], week: number, year = 2026): CareerPosition {
  return { seasonId: `season-${year}`, year, week, totalWeeks: 18, stage };
}

describe('a fast-forward target', () => {
  it('after week N is reached once that week closed', () => {
    const target = { kind: 'week', week: 5 } as const;

    expect(targetReached(target, at('regular', 5), 2026)).toBe(false);
    expect(targetReached(target, at('regular', 6), 2026)).toBe(true);
  });

  it('the end of the regular season is reached when the playoffs are seeded', () => {
    const target = { kind: 'regularSeasonEnd' } as const;

    expect(targetReached(target, at('regular', 18), 2026)).toBe(false);
    expect(targetReached(target, at('playoffs', 19), 2026)).toBe(true);
  });

  it('the Super Bowl is reached when the season is completed', () => {
    const target = { kind: 'superBowl' } as const;

    expect(targetReached(target, at('playoffs', 22), 2026)).toBe(false);
    expect(targetReached(target, at('completed', 22), 2026)).toBe(true);
  });

  it('the next season is reached at week 1 of a later year than the run started in', () => {
    const target = { kind: 'nextSeason' } as const;

    expect(targetReached(target, at('completed', 22), 2026)).toBe(false);
    expect(targetReached(target, at('regular', 1, 2027), 2026)).toBe(true);
  });

  it('is refused when the career is already past it, saying where the career is', () => {
    expect(targetRefusal({ kind: 'week', week: 3 }, at('regular', 7))).toBe(
      'A carreira já está na semana 7 de 2026.'
    );
    expect(targetRefusal({ kind: 'regularSeasonEnd' }, at('playoffs', 20))).toBe(
      'A carreira já está na semana 20 de 2026, nos playoffs.'
    );
    expect(targetRefusal({ kind: 'superBowl' }, at('completed', 22))).toBe(
      'A carreira já está na semana 22 de 2026, temporada encerrada.'
    );
  });

  it('is refused for a week outside the regular season', () => {
    expect(targetRefusal({ kind: 'week', week: 18 }, at('regular', 1))).toBe(
      'Escolha uma semana de 1 a 17.'
    );
    expect(targetRefusal({ kind: 'week', week: 0 }, at('regular', 1))).toBe(
      'Escolha uma semana de 1 a 17.'
    );
  });

  it('leaves a scenario to the scenario rules, never reached nor refused by the calendar', () => {
    const target = { kind: 'scenario', scenario: { kind: 'champion' } } as const;

    expect(targetReached(target, at('completed', 22), 2026)).toBe(false);
    expect(targetReached(target, at('regular', 1, 2027), 2026)).toBe(false);
    expect(targetRefusal(target, at('completed', 22))).toBeNull();
  });

  it('is accepted when it lies ahead', () => {
    expect(targetRefusal({ kind: 'week', week: 3 }, at('regular', 2))).toBeNull();
    expect(targetRefusal({ kind: 'nextSeason' }, at('completed', 22))).toBeNull();
  });
});
