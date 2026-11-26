// @vitest-environment jsdom
import { renderToString } from 'react-dom/server';
import { prerender } from 'react-dom/static';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { SiteFrame } from './siteFrame';

import type { HomeHighlightCard } from '@/components/highlightsSection/types';

let highlights: HomeHighlightCard[] = [];

vi.mock('@/components/gameButton/readGameButtonState', () => ({
  readGameButtonState: () => Promise.resolve(null),
}));

vi.mock('@/components/highlightsSection/readHomeHighlights', () => ({
  readHomeHighlights: () => Promise.resolve(highlights),
}));

afterEach(() => {
  highlights = [];
  document.body.innerHTML = '';
});

async function headerLinks(): Promise<{ text: string | null; href: string | null }[]> {
  const { prelude } = await prerender(
    <SiteFrame>
      <p>conteúdo</p>
    </SiteFrame>
  );
  document.body.innerHTML = await new Response(prelude).text();
  return [...document.querySelectorAll('header nav a')].map((link) => ({
    text: link.textContent,
    href: link.getAttribute('href'),
  }));
}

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

  it('adds NOVIDADES between RECURSOS and FAQ when there are highlights', async () => {
    highlights = [{ headline: 'A', sentence: 'B', version: '1.5.0', deployedAt: undefined }];

    const links = await headerLinks();

    expect(links.slice(0, 4)).toEqual([
      { text: 'PRÉVIA', href: '/#preview' },
      { text: 'RECURSOS', href: '/#features' },
      { text: 'NOVIDADES', href: '/#novidades' },
      { text: 'FAQ', href: '/#faq' },
    ]);
  });

  it('keeps today’s three links with none', async () => {
    const links = await headerLinks();

    expect(links.slice(0, 3).map(({ text }) => text)).toEqual(['PRÉVIA', 'RECURSOS', 'FAQ']);
    expect(links.map(({ text }) => text)).not.toContain('NOVIDADES');
  });
});
