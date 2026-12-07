import { describe, expect, it } from 'vitest';

import { leaderCategoriesOf, leaderColumnOf, positionsOfLeaderCategory } from './leaderCategories';

const categories = (position: string) =>
  leaderCategoriesOf(position).map((column) => column.category);

describe('leaderCategoriesOf', () => {
  it('ranks each position group in the leader categories of its stats', () => {
    expect(categories('QB')).toEqual(['passingYards', 'passingTouchdowns']);
    expect(categories('RB')).toEqual([
      'rushingYards',
      'rushingTouchdowns',
      'receivingYards',
      'receivingTouchdowns',
    ]);
    expect(categories('FB')).toEqual(categories('RB'));
    expect(categories('TE')).toEqual(['receivingYards', 'receivingTouchdowns']);
    expect(categories('SS')).toEqual(['tackles', 'sacks', 'interceptions']);
    expect(categories('P')).toEqual(['puntYards']);
  });

  it('keeps the kickers and punters among their own, as the leaders view does', () => {
    expect(leaderCategoriesOf('K')).toEqual([
      expect.objectContaining({ category: 'fieldGoalsMade', position: 'K' }),
      expect.objectContaining({ category: 'extraPointsMade', position: 'K' }),
    ]);
    expect(leaderCategoriesOf('P')[0]?.position).toBe('P');
  });

  it('ranks linemen and long snappers in nothing', () => {
    expect(categories('LT')).toEqual([]);
    expect(categories('LS')).toEqual([]);
  });
});

describe('positionsOfLeaderCategory', () => {
  it('lists the positions that play each category', () => {
    expect(positionsOfLeaderCategory('passingYards')).toEqual(['QB']);
    expect(positionsOfLeaderCategory('rushingYards')).toEqual(['RB', 'FB']);
    expect(positionsOfLeaderCategory('receivingTouchdowns')).toEqual(['RB', 'FB', 'WR', 'TE']);
    for (const category of ['tackles', 'sacks', 'interceptions'] as const) {
      expect(positionsOfLeaderCategory(category)).toEqual([
        'DE',
        'DT',
        'NT',
        'OLB',
        'ILB',
        'MLB',
        'CB',
        'FS',
        'SS',
      ]);
    }
    expect(positionsOfLeaderCategory('fieldGoalsMade')).toEqual(['K']);
    expect(positionsOfLeaderCategory('extraPointsMade')).toEqual(['K']);
    expect(positionsOfLeaderCategory('puntYards')).toEqual(['P']);
  });
});

describe('leaderColumnOf', () => {
  it('gives the column of a category, with the field goal tie-break', () => {
    expect(leaderColumnOf('fieldGoalsMade')).toMatchObject({
      column: 'field_goals_made',
      tiebreak: 'field_goals_attempted',
    });
    expect(leaderColumnOf('interceptions').column).toBe('defensive_interceptions');
    expect(leaderColumnOf('passingYards').tiebreak).toBeUndefined();
  });
});
