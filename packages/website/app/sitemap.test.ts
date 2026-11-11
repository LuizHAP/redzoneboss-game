import { describe, expect, it } from 'vitest';

import sitemap from './sitemap';

describe('sitemap.xml', () => {
  it('lists the home page, the partner, supporter, privacy and coach ranking pages', () => {
    expect(sitemap()).toEqual([
      { url: 'https://redzoneboss.com' },
      { url: 'https://redzoneboss.com/partners' },
      { url: 'https://redzoneboss.com/supporters' },
      { url: 'https://redzoneboss.com/privacy' },
      { url: 'https://redzoneboss.com/ranking' },
    ]);
  });
});
