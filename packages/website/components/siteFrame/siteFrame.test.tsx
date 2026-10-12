import { renderToString } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

import { SiteFrame } from './siteFrame';

vi.mock('@/components/gameButton/readGameButtonState', () => ({
  readGameButtonState: () => Promise.resolve(null),
}));

describe('SiteFrame', () => {
  it('puts the page between the site header and the footer', () => {
    const html = renderToString(
      <SiteFrame>
        <p>conteúdo</p>
      </SiteFrame>
    );

    expect(html).toMatch(/^<header[\s\S]*<\/header><main><p>conteúdo<\/p><\/main><footer/);
    expect(html).toContain('href="/#signup"');
    expect(html).toContain('href="/privacy"');
  });
});
