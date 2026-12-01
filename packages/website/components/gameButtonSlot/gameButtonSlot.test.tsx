// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import type { ReactElement } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { GameButtonSlot } from './gameButtonSlot';

let state: { hasSession: boolean } | null = null;
vi.mock('@/components/gameButton/readGameButtonState', () => ({
  readGameButtonState: () => Promise.resolve(state),
}));
vi.mock('@/lib/analytics/trackEvent', () => ({ trackEvent: vi.fn() }));
vi.mock('next/navigation', () => ({ usePathname: () => '/' }));

afterEach(cleanup);

async function renderSlot() {
  const slot = await GameButtonSlot({
    placement: 'top',
    secondary: <a href="#signup">Entrar na lista</a>,
    closed: <a href="#preview">Ver o jogo</a>,
  });
  render(<div data-testid="slot">{slot as ReactElement}</div>);
  return [...screen.getByTestId('slot').querySelectorAll('a')].map((link) => link.textContent);
}

describe('GameButtonSlot', () => {
  it('puts the game button first and the secondary action after it while the game is open', async () => {
    state = { hasSession: false };

    expect(await renderSlot()).toEqual(['Jogar', 'Entrar na lista']);
  });

  it('shows only the closed layout while the game is closed', async () => {
    state = null;

    expect(await renderSlot()).toEqual(['Ver o jogo']);
  });
});
