// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';

import { SiteHeader } from './siteHeader';

import type { GameButtonState } from '@/components/gameButton/types';
import { prerenderForTest } from '@/components/testing/prerenderForTest';

let game: GameButtonState | null = null;
vi.mock('@/components/gameButton/readGameButtonState', () => ({
  readGameButtonState: () => Promise.resolve(game),
}));
vi.mock('@/components/highlightsNavLink/highlightsNavLink', () => ({
  HighlightsNavLink: () => null,
}));
vi.mock('@/lib/analytics/trackEvent', () => ({ trackEvent: vi.fn() }));
vi.mock('next/navigation', () => ({ usePathname: () => '/' }));

afterEach(() => {
  document.body.innerHTML = '';
});

async function headerButtons(state: GameButtonState | null) {
  game = state;
  const body = await prerenderForTest(<SiteHeader />);
  return [...body.querySelectorAll('nav > a')].map((link) => ({
    text: link.textContent,
    red: link.className.includes('bg-site-red'),
    outline: link.className.includes('border-site-outline'),
  }));
}

describe('SiteHeader', () => {
  it('makes the game button the red one and the newsletter the outline one while the game is open', async () => {
    expect(await headerButtons({ hasSession: false })).toEqual([
      { text: 'Jogar', red: true, outline: false },
      { text: 'RECEBER NOVIDADES', red: false, outline: true },
    ]);
  });

  it('keeps the newsletter button red and alone while the game is closed', async () => {
    expect(await headerButtons(null)).toEqual([
      { text: 'RECEBER NOVIDADES', red: true, outline: false },
    ]);
  });
});
