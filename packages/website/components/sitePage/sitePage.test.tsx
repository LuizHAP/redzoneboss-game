// @vitest-environment jsdom
import { cleanup, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { SitePage } from './sitePage';

vi.mock('@/components/signupForm/signupForm', () => ({
  SignupForm: () => <form aria-label="signup form" />,
}));
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn() }),
  usePathname: () => '/',
}));
vi.mock('posthog-js/react', () => ({ usePostHog: () => undefined }));

afterEach(cleanup);

function hrefOf(name: string): string | null {
  return screen.getByRole('link', { name }).getAttribute('href');
}

describe('SitePage', () => {
  it('opens with the header and the top section in Portuguese', () => {
    const { container } = render(<SitePage lang="pt-BR" game={null} />);

    expect(container.firstElementChild?.getAttribute('lang')).toBe('pt-BR');
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(
      'Chame as jogadas.Comande a franquia.'
    );
    expect(hrefOf('PRÉVIA')).toBe('#preview');
    expect(hrefOf('RECURSOS')).toBe('#features');
    expect(hrefOf('FAQ')).toBe('#faq');
    expect(hrefOf('RECEBER NOVIDADES')).toBe('#signup');
    expect(hrefOf('ENTRAR NA LISTA')).toBe('#signup');
    expect(hrefOf('VER O JOGO')).toBe('#preview');
  });

  it('holds the signup form in the #signup card of the #top section', () => {
    const { container } = render(<SitePage lang="pt-BR" game={null} />);

    const top = container.querySelector('section#top');
    const card = top?.querySelector('#signup');

    expect(card).not.toBeNull();
    expect(within(card as HTMLElement).getByRole('form', { name: 'signup form' })).toBeTruthy();
  });

  it('speaks English when asked', () => {
    const { container } = render(<SitePage lang="en-US" game={null} />);

    expect(container.firstElementChild?.getAttribute('lang')).toBe('en-US');
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(
      'Call the plays.Run the franchise.'
    );
    expect(hrefOf('GET UPDATES')).toBe('#signup');
    expect(hrefOf('SEE THE GAME')).toBe('#preview');
  });

  it('links the wordmark to the top of the page', () => {
    render(<SitePage lang="pt-BR" game={null} />);

    expect(hrefOf('Redzone Boss')).toBe('#top');
  });

  it('lays the sections out in the design’s order', () => {
    const { container } = render(<SitePage lang="pt-BR" game={null} />);

    const sections = [...container.querySelectorAll('main > section')];

    expect(sections.map((section) => section.id)).toEqual([
      'top',
      'preview',
      '',
      'features',
      'faq',
      '',
    ]);
    expect(sections.slice(1).map((section) => section.querySelector('h2')?.textContent)).toEqual([
      'Seu QG de franquia',
      'Um manager de verdade para o futebol americano',
      'Do escritório à beira do campo',
      'FAQ',
      'Feito com a comunidade',
    ]);
  });

  it('shows the Central with its note in the preview', () => {
    render(<SitePage lang="en-US" game={null} />);

    expect(screen.getByRole('img', { name: 'The Redzone Boss Central screen' })).toBeTruthy();
    expect(screen.getByText('Career Mode screen in development. Details may change.')).toBeTruthy();
  });

  it('numbers the four features', () => {
    const { container } = render(<SitePage lang="pt-BR" game={null} />);

    const tiles = [...container.querySelectorAll('#features h3')].map((title) => [
      title.previousElementSibling?.textContent,
      title.textContent,
    ]);

    expect(tiles).toEqual([
      ['01', 'Play calling em tempo real'],
      ['02', 'Arquitetura de franquia'],
      ['03', 'Modo Carreira'],
      ['04', 'Simulação guiada por dados'],
    ]);
  });

  it('keeps one FAQ answer open at a time, the first one to start', () => {
    const { container } = render(<SitePage lang="pt-BR" game={null} />);

    const items = [...container.querySelectorAll('#faq details')];

    expect(items).toHaveLength(5);
    expect(items.map((item) => item.getAttribute('name'))).toEqual(Array(5).fill('site-faq'));
    expect(items.map((item) => item.hasAttribute('open'))).toEqual([
      true,
      false,
      false,
      false,
      false,
    ]);
    expect(items[0]?.querySelector('summary')?.textContent).toContain(
      'Quando o jogo será lançado?'
    );
  });

  it('links the project’s email and Instagram in the community section', () => {
    render(<SitePage lang="pt-BR" game={null} />);

    expect(hrefOf('redzonebossgame@gmail.com')).toBe('mailto:redzonebossgame@gmail.com');
    expect(hrefOf('INSTAGRAM')).toBe('https://www.instagram.com/redzoneboss.game/');
  });

  it('ends with the footer', () => {
    render(<SitePage lang="en-US" game={null} />);

    const footer = screen.getByRole('contentinfo');

    expect(within(footer).getByRole('img', { name: 'Redzone Boss' })).toBeTruthy();
    expect(within(footer).getByText('© 2026 Redzone Boss. Independent project.')).toBeTruthy();
  });

  it('shows no game button while the game is closed', () => {
    render(<SitePage lang="pt-BR" game={null} />);

    expect(hrefOf('VER O JOGO')).toBe('#preview');
    expect(
      screen.getAllByRole('link').filter((link) => link.getAttribute('href') === '/jogar')
    ).toHaveLength(0);
  });

  it('puts the game button in the header and in place of “Ver o jogo” once the game is open', () => {
    const { container } = render(<SitePage lang="pt-BR" game={{ hasSession: false }} />);

    const header = container.querySelector('header') as HTMLElement;
    const top = container.querySelector('section#top') as HTMLElement;

    expect(within(header).getByRole('link', { name: 'Jogar' }).getAttribute('href')).toBe('/jogar');
    expect(within(top).getByRole('link', { name: 'Jogar' }).getAttribute('href')).toBe('/jogar');
    expect(screen.queryByRole('link', { name: 'VER O JOGO' })).toBeNull();
  });

  it('says “Continue” in both places to a player with a session', () => {
    render(<SitePage lang="en-US" game={{ hasSession: true }} />);

    expect(screen.getAllByRole('link', { name: 'Continue' })).toHaveLength(2);
    expect(screen.queryByRole('link', { name: 'SEE THE GAME' })).toBeNull();
  });
});
