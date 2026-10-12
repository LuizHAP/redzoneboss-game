import { renderToString } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';

import type { Supporter } from '@/lib/supporters/types';

const list: { supporters: Supporter[] } = { supporters: [] };

vi.mock('@/lib/supporters/supporters', () => ({
  get supporters() {
    return list.supporters;
  },
}));

async function renderPage() {
  const { default: SupportersPage } = await import('./page');
  return renderToString(<SupportersPage />);
}

afterEach(() => {
  list.supporters = [];
});

describe('the supporters page', () => {
  it('invites people to the partner program while the list is empty', async () => {
    const html = await renderPage();

    expect(html).toContain('href="/partners"');
    expect(html).not.toContain('<li');
  });

  it('lists each supporter with a link to their profile', async () => {
    list.supporters = [
      { name: 'Quarta Pra Uma', platform: 'podcast', profileUrl: 'https://example.test/quarta' },
    ];

    const html = await renderPage();

    expect(html).toContain('Quarta Pra Uma');
    expect(html).toContain('Podcast');
    expect(html).toMatch(
      /href="https:\/\/example\.test\/quarta" target="_blank" rel="noopener noreferrer"/
    );
  });

  it('sits between the site header and the footer', async () => {
    const html = await renderPage();

    expect(html).toMatch(/^<header[\s\S]*<main>[\s\S]*<\/main><footer/);
  });

  it('has its own title and address', async () => {
    const { metadata } = await import('./page');

    expect(metadata.title).toBe('Apoiadores · Redzone Boss');
    expect(metadata.alternates).toEqual({ canonical: '/supporters' });
  });
});
