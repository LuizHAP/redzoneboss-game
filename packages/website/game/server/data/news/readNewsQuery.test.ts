import { describe, expect, it } from 'vitest';

import { MAX_NEWS_PAGE, readNewsQuery } from './readNewsQuery';

describe('the news page address', () => {
  it('reads a known type, the page and the Central as the source', () => {
    expect(readNewsQuery({ type: 'record', page: '3', from: 'central' })).toEqual({
      type: 'record',
      page: 3,
      source: 'central',
    });
  });

  it('reads market as a type', () => {
    expect(readNewsQuery({ type: 'market' }).type).toBe('market');
  });

  it('reads the coaching type', () => {
    expect(readNewsQuery({ type: 'coaching' }).type).toBe('coaching');
  });

  it('reads injury as a type', () => {
    expect(readNewsQuery({ type: 'injury' }).type).toBe('injury');
  });

  it('shows all, the first page and the menu as the source by default', () => {
    expect(readNewsQuery({})).toEqual({ type: null, page: 1, source: 'menu' });
  });

  it.each(['x', '', 'RESULT', ['bogus']])('shows all for the type %j', (type) => {
    expect(readNewsQuery({ type }).type).toBeNull();
  });

  it.each(['0', '-2', '1.5', 'abc', ''])('falls back to the first page for %j', (page) => {
    expect(readNewsQuery({ page }).page).toBe(1);
  });

  it('takes the first of a repeated value and caps the page', () => {
    expect(readNewsQuery({ type: ['result', 'record'] }).type).toBe('result');
    expect(readNewsQuery({ page: '99999' }).page).toBe(MAX_NEWS_PAGE);
  });
});
