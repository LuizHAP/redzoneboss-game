import { describe, expect, it } from 'vitest';

import sitemap from './sitemap';

describe('sitemap.xml', () => {
  it('lists the home page and the partner, supporter and privacy pages', () => {
    expect(sitemap()).toEqual([
      { url: 'https://redzoneboss.com' },
      { url: 'https://redzoneboss.com/partners' },
      { url: 'https://redzoneboss.com/supporters' },
      { url: 'https://redzoneboss.com/privacy' },
    ]);
  });
});
