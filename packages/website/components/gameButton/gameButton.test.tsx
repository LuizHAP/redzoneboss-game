// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { GameButton } from './gameButton';

const trackEvent = vi.fn();
vi.mock('@/lib/analytics/trackEvent', () => ({
  trackEvent: (...args: unknown[]) => trackEvent(...args),
}));
vi.mock('next/navigation', () => ({ usePathname: () => '/' }));

afterEach(cleanup);
beforeEach(() => {
  trackEvent.mockClear();
});

function renderBoth() {
  render(
    <>
      <GameButton hasSession={false} placement="top" />
      <GameButton hasSession placement="header" />
    </>
  );
  return {
    top: screen.getByRole('link', { name: 'Jogar' }),
    header: screen.getByRole('link', { name: 'Continuar' }),
  };
}

describe('GameButton', () => {
  it('invites a visitor without a session to play the game', () => {
    render(<GameButton hasSession={false} placement="top" />);

    expect(screen.getByRole('link', { name: 'Jogar' }).getAttribute('href')).toBe('/play');
  });

  it('invites a player with a session to continue', () => {
    render(<GameButton hasSession placement="header" />);

    expect(screen.getByRole('link', { name: 'Continuar' }).getAttribute('href')).toBe('/play');
  });

  it('is the red primary button, taller and wider in the top section than in the header', () => {
    const { top, header } = renderBoth();

    expect(top.className).toContain('bg-site-red');
    expect(top.className).not.toContain('border-site-outline');
    expect(top.className).toContain('h-[52px]');
    expect(top.className.split(' ')).toContain('px-[26px]');
    expect(header.className).toContain('bg-site-red');
    expect(header.className).toContain('h-[38px]');
  });

  it('shows in the header at every width', () => {
    const { top, header } = renderBoth();

    expect(header.className.split(' ')).not.toContain('hidden');
    expect(header.className.split(' ')).toContain('inline-flex');
    expect(top.className.split(' ')).not.toContain('hidden');
  });

  it('records the click with its place on the page', () => {
    const { top, header } = renderBoth();

    fireEvent.click(header);
    fireEvent.click(top);

    expect(trackEvent.mock.calls).toEqual([
      [
        'link_clicked',
        {
          from_page: '/',
          to_page: '/play',
          link_url: '/play',
          link_target: 'header',
          link_text: 'Continuar',
        },
      ],
      [
        'link_clicked',
        {
          from_page: '/',
          to_page: '/play',
          link_url: '/play',
          link_target: 'top',
          link_text: 'Jogar',
        },
      ],
    ]);
  });
});
