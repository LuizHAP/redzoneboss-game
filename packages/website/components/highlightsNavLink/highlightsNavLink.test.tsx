// @vitest-environment jsdom
import { screen } from '@testing-library/react';
import { prerender } from 'react-dom/static';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { HighlightsNavLink } from './highlightsNavLink';

import type { HomeHighlightCard } from '@/components/highlightsSection/types';

let highlights: HomeHighlightCard[] = [];

vi.mock('@/components/highlightsSection/readHomeHighlights', () => ({
  readHomeHighlights: () => Promise.resolve(highlights),
}));

afterEach(() => {
  document.body.innerHTML = '';
});

async function render(list: HomeHighlightCard[]) {
  highlights = list;
  const { prelude } = await prerender(<HighlightsNavLink className="nav-link" />);
  document.body.innerHTML = await new Response(prelude).text();
}

describe('HighlightsNavLink', () => {
  it('links to the area with the class it was given when there are highlights', async () => {
    await render([{ headline: 'A', sentence: 'B', version: '1.5.0', deployedAt: undefined }]);

    const link = screen.getByRole('link', { name: 'NOVIDADES' });
    expect(link.getAttribute('href')).toBe('/#novidades');
    expect(link.className).toBe('nav-link');
  });

  it('renders nothing with none', async () => {
    await render([]);

    expect(document.body.innerHTML).toBe('');
  });
});
