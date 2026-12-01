// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';

import { TopSection } from './topSection';

import type { GameButtonState } from '@/components/gameButton/types';
import { prerenderForTest } from '@/components/testing/prerenderForTest';

let game: GameButtonState | null = null;
vi.mock('@/components/gameButton/readGameButtonState', () => ({
  readGameButtonState: () => Promise.resolve(game),
}));
vi.mock('@/components/signupForm/signupForm', () => ({
  SignupForm: () => <form aria-label="signup form" />,
}));
vi.mock('@/lib/analytics/trackEvent', () => ({ trackEvent: vi.fn() }));
vi.mock('next/navigation', () => ({ usePathname: () => '/' }));

afterEach(() => {
  document.body.innerHTML = '';
});

async function topButtons(state: GameButtonState | null) {
  game = state;
  const body = await prerenderForTest(<TopSection />);
  return [...body.querySelectorAll('#top .flex-wrap > a')].map((link) => ({
    text: link.textContent,
    red: link.className.includes('bg-site-red'),
    outline: link.className.includes('border-site-outline'),
  }));
}

describe('TopSection', () => {
  it('puts the red game button first and the list as the outline one while the game is open', async () => {
    expect(await topButtons({ hasSession: true })).toEqual([
      { text: 'Continuar', red: true, outline: false },
      { text: 'ENTRAR NA LISTA', red: false, outline: true },
    ]);
  });

  it('keeps the red list button and the outline preview button while the game is closed', async () => {
    expect(await topButtons(null)).toEqual([
      { text: 'ENTRAR NA LISTA', red: true, outline: false },
      { text: 'VER O JOGO', red: false, outline: true },
    ]);
  });
});
