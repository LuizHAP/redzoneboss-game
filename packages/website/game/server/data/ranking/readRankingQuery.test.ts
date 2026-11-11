import { describe, expect, it } from 'vitest';

import { readRankingQuery } from './readRankingQuery';

describe('reading the ranking board from the address', () => {
  it('takes a known board', () => {
    expect(readRankingQuery({ board: 'season' })).toEqual({ board: 'season' });
    expect(readRankingQuery({ board: 'career' })).toEqual({ board: 'career' });
    expect(readRankingQuery({ board: ['season', 'career'] })).toEqual({ board: 'season' });
  });

  it('falls back to the week board when there is none or it is not known', () => {
    expect(readRankingQuery({})).toEqual({ board: 'week' });
    expect(readRankingQuery({ board: 'all-time' })).toEqual({ board: 'week' });
    expect(readRankingQuery({ board: '' })).toEqual({ board: 'week' });
  });
});
