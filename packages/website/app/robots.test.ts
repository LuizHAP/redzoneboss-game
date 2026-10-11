import { describe, expect, it } from 'vitest';

import robots from './robots';

describe('robots.txt', () => {
  it('lets crawlers in, keeps them out of the game and the API, and points to the sitemap', () => {
    expect(robots()).toEqual({
      rules: { userAgent: '*', allow: '/', disallow: ['/jogar', '/api/'] },
      sitemap: 'https://redzoneboss.com/sitemap.xml',
    });
  });
});
