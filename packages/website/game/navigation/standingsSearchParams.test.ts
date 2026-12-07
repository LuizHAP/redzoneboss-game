import { LEADER_CATEGORIES } from '@endzone/shared/types/playerPage';
import { describe, expect, it } from 'vitest';

import { loadStandingsSearchParams } from './standingsSearchParams';

describe('loadStandingsSearchParams subTab', () => {
  it.each(LEADER_CATEGORIES)('reads %s', (category) => {
    expect(loadStandingsSearchParams({ subTab: category }).subTab).toBe(category);
  });

  it('defaults to passing yards when absent', () => {
    expect(loadStandingsSearchParams({}).subTab).toBe('passingYards');
  });

  it('falls back to passing yards for an unknown value', () => {
    expect(loadStandingsSearchParams({ subTab: 'drop table' }).subTab).toBe('passingYards');
  });

  it('leaves the other params alone', () => {
    const search = loadStandingsSearchParams({ tab: 'players', subTab: 'sacks', week: '4' });
    expect(search).toMatchObject({ tab: 'players', week: '4', subTab: 'sacks' });
  });
});
