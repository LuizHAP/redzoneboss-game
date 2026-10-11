// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { GameButton } from './gameButton';

afterEach(cleanup);

describe('GameButton', () => {
  it('invites a visitor without a session to play the game', () => {
    render(<GameButton hasSession={false} placement="top" />);

    expect(screen.getByRole('link', { name: 'Jogar' }).getAttribute('href')).toBe('/jogar');
  });

  it('invites a player with a session to continue', () => {
    render(<GameButton hasSession placement="header" />);

    expect(screen.getByRole('link', { name: 'Continuar' }).getAttribute('href')).toBe('/jogar');
  });

  it('takes the outline look, taller in the top section than in the header', () => {
    render(
      <>
        <GameButton hasSession={false} placement="top" />
        <GameButton hasSession placement="header" />
      </>
    );

    const top = screen.getByRole('link', { name: 'Jogar' }).className;
    const header = screen.getByRole('link', { name: 'Continuar' }).className;

    expect(top).toContain('border-site-outline');
    expect(top).toContain('h-[52px]');
    expect(header).toContain('border-site-outline');
    expect(header).toContain('h-[38px]');
  });

  it('hides from narrow screens in the header, like the signup link next to it', () => {
    render(
      <>
        <GameButton hasSession={false} placement="top" />
        <GameButton hasSession placement="header" />
      </>
    );

    const top = screen.getByRole('link', { name: 'Jogar' }).className.split(' ');
    const header = screen.getByRole('link', { name: 'Continuar' }).className.split(' ');

    expect(header).toEqual(expect.arrayContaining(['hidden', 'min-[760px]:inline-flex']));
    expect(header).not.toContain('inline-flex');
    expect(top).toContain('inline-flex');
    expect(top).not.toContain('hidden');
  });
});
