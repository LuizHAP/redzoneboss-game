import { describe, expect, it } from 'vitest';

import { highlightColumns } from './highlightColumns';

describe('highlightColumns', () => {
  it('puts one card in a column of at most 380px from the site breakpoint', () => {
    expect(highlightColumns(1)).toBe(
      'grid grid-cols-1 gap-4 min-[760px]:grid-cols-[minmax(0,380px)]'
    );
  });

  it('puts two cards in two columns of at most 380px', () => {
    expect(highlightColumns(2)).toBe(
      'grid grid-cols-1 gap-4 min-[760px]:grid-cols-[repeat(2,minmax(0,380px))]'
    );
  });

  it('puts three cards in three equal columns', () => {
    expect(highlightColumns(3)).toBe('grid grid-cols-1 gap-4 min-[760px]:grid-cols-3');
  });
});
