import { describe, expect, it } from 'vitest';

import { readGroupBoardQuery } from './readGroupBoardQuery';

describe('readGroupBoardQuery', () => {
  it.each(['week', 'season', 'career'])('reads board=%s', (board) => {
    expect(readGroupBoardQuery({ board })).toEqual({ board });
  });

  it.each([{}, { board: 'all' }, { board: '' }, { board: undefined }])(
    'falls back to week for %j',
    (params) => {
      expect(readGroupBoardQuery(params)).toEqual({ board: 'week' });
    }
  );

  it('reads the first of a repeated board', () => {
    expect(readGroupBoardQuery({ board: ['career', 'season'] })).toEqual({ board: 'career' });
  });
});
