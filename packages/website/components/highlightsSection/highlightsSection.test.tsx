// @vitest-environment jsdom
import { screen, within } from '@testing-library/react';
import { prerender } from 'react-dom/static';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { HighlightsSection } from './highlightsSection';
import type { HomeHighlightCard } from './types';

let highlights: HomeHighlightCard[] = [];

vi.mock('./readHomeHighlights', () => ({
  readHomeHighlights: () => Promise.resolve(highlights),
}));

const card = (headline: string, overrides: Partial<HomeHighlightCard> = {}): HomeHighlightCard => ({
  headline,
  sentence: `Frase de ${headline}.`,
  version: '1.5.0',
  deployedAt: '2026-11-25T14:03:00Z',
  ...overrides,
});

afterEach(() => {
  document.body.innerHTML = '';
});

async function render(list: HomeHighlightCard[]): Promise<HTMLElement> {
  highlights = list;
  const { prelude } = await prerender(<HighlightsSection />);
  document.body.innerHTML = await new Response(prelude).text();
  return document.body;
}

describe('HighlightsSection', () => {
  it('shows the eyebrow, the title and one card per highlight, in order', async () => {
    const container = await render([card('Um'), card('Dois'), card('Três')]);

    const section = container.querySelector('section#novidades') as HTMLElement;
    expect(section.textContent).toContain('NOVIDADES NO JOGO');
    expect(within(section).getByRole('heading', { level: 2 }).textContent).toBe(
      'O que chegou ao jogo'
    );
    const items = [...section.querySelectorAll('li')];
    expect(items.map((item) => item.querySelector('h3')?.textContent)).toEqual([
      'Um',
      'Dois',
      'Três',
    ]);
    expect(items[1]?.querySelector('p')?.textContent).toBe('Frase de Dois.');
  });

  it('shows the version chip and the date above the headline', async () => {
    const container = await render([card('Um')]);

    const item = container.querySelector('li') as HTMLElement;
    const meta = item.firstElementChild as HTMLElement;
    expect(meta.textContent).toContain('v1.5.0');
    expect(meta.textContent).toContain('25 nov 2026');
    expect(meta.nextElementSibling?.tagName).toBe('H3');
  });

  it('shows the chip and no date when the date is unknown', async () => {
    const container = await render([card('Um', { deployedAt: undefined })]);

    const meta = (container.querySelector('li') as HTMLElement).firstElementChild as HTMLElement;
    expect(meta.textContent).toBe('v1.5.0');
  });

  it('holds no link, no button and no commit or address text', async () => {
    const container = await render([card('Um'), card('Dois')]);

    const section = container.querySelector('section#novidades') as HTMLElement;
    expect(within(section).queryAllByRole('link')).toHaveLength(0);
    expect(within(section).queryAllByRole('button')).toHaveLength(0);
    expect(section.textContent).not.toMatch(/https?:|commit|vercel/i);
  });

  it('renders markup and emphasis as typed text', async () => {
    const container = await render([card('<script>x</script>', { sentence: '**x**' })]);

    expect(container.querySelector('script')).toBeNull();
    expect(screen.getByText('<script>x</script>')).toBeTruthy();
    expect(screen.getByText('**x**')).toBeTruthy();
  });

  it.each([1, 2])('renders %i card(s)', async (count) => {
    const container = await render([card('Um'), card('Dois')].slice(0, count));

    expect(container.querySelectorAll('section#novidades li')).toHaveLength(count);
  });

  it('renders nothing for no highlight', async () => {
    const container = await render([]);

    expect(container.querySelector('section')).toBeNull();
    expect(container.querySelector('h2')).toBeNull();
    expect(container.textContent).toBe('');
  });
});
