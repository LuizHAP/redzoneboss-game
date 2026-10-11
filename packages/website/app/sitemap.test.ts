import { describe, expect, it } from 'vitest';

import sitemap from './sitemap';

describe('sitemap.xml', () => {
  it('lists the home page, and only the home page', () => {
    expect(sitemap()).toEqual([{ url: 'https://redzoneboss.com' }]);
  });
});
