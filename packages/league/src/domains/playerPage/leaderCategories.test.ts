import { describe, expect, it } from 'vitest';

import { leaderCategoriesOf } from './leaderCategories';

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
