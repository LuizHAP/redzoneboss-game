// @vitest-environment jsdom
import { screen, within } from '@testing-library/react';
import { prerender } from 'react-dom/static';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { SitePage } from './sitePage';

import type { GameButtonState } from '@/components/gameButton/types';
import type { HomeHighlightCard } from '@/components/highlightsSection/types';

let game: GameButtonState | null = null;
let highlights: HomeHighlightCard[] = [];

vi.mock('@/components/gameButton/readGameButtonState', () => ({
  readGameButtonState: () => Promise.resolve(game),
}));

vi.mock('@/components/highlightsSection/readHomeHighlights', () => ({
  readHomeHighlights: () => Promise.resolve(highlights),
}));

vi.mock('@/components/signupForm/signupForm', () => ({
  SignupForm: () => <form aria-label="signup form" />,
}));
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn() }),
  usePathname: () => '/',
}));
vi.mock('posthog-js/react', () => ({ usePostHog: () => undefined }));

afterEach(() => {
  document.body.innerHTML = '';
  highlights = [];
});

async function renderSitePage(state: GameButtonState | null = null): Promise<HTMLElement> {
  game = state;
  const { prelude } = await prerender(<SitePage />);
  document.body.innerHTML = await new Response(prelude).text();
  return document.body;
}

// jsdom does not run the inline script that moves a streamed boundary into its slot and drops
// the fallback rendered next to it.
function settleStreamed(container: HTMLElement): void {
  container.querySelectorAll<HTMLElement>('div[hidden][id^="S:"]').forEach((streamed) => {
    const slot = container.querySelector(`template#B\\:${streamed.id.slice(2)}`);
    while (slot?.nextSibling && !(slot.nextSibling instanceof Comment)) slot.nextSibling.remove();
    slot?.replaceWith(...streamed.childNodes);
    streamed.remove();
  });
}

function hrefOf(name: string): string | null {
  return screen.getByRole('link', { name }).getAttribute('href');
}

describe('SitePage', () => {
  it('opens with the header and the top section in Portuguese', async () => {
    await renderSitePage();

    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(
      'Chame as jogadas.Comande a franquia.'
    );
    expect(hrefOf('PRÉVIA')).toBe('/#preview');
    expect(hrefOf('RECURSOS')).toBe('/#features');
    expect(hrefOf('FAQ')).toBe('/#faq');
    expect(hrefOf('RECEBER NOVIDADES')).toBe('/#signup');
    expect(hrefOf('ENTRAR NA LISTA')).toBe('#signup');
    expect(hrefOf('VER O JOGO')).toBe('#preview');
  });

  it('holds the signup form in the #signup card of the #top section', async () => {
    const container = await renderSitePage();

    const top = container.querySelector('section#top');
    const card = top?.querySelector('#signup');

    expect(card).not.toBeNull();
    expect(within(card as HTMLElement).getByRole('form', { name: 'signup form' })).toBeTruthy();
  });

  it('offers no other language', async () => {
    await renderSitePage();

    expect(screen.queryByRole('group', { name: 'Idioma' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'EN' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'PT' })).toBeNull();
  });

  it('links the wordmark to the top of the page', async () => {
    await renderSitePage();

    expect(hrefOf('Redzone Boss')).toBe('/#top');
  });

  it('lays the sections out in the design’s order', async () => {
    const container = await renderSitePage();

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

  it('shows the Central with its note in the preview', async () => {
    await renderSitePage();

    expect(screen.getByRole('img', { name: 'Tela da Central do Redzone Boss' })).toBeTruthy();
    expect(
      screen.getByText('Tela do Modo Carreira em desenvolvimento. Detalhes podem mudar.')
    ).toBeTruthy();
  });

  it('numbers the four features', async () => {
    const container = await renderSitePage();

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

  it('keeps one FAQ answer open at a time, the first one to start', async () => {
    const container = await renderSitePage();

    const items = [...container.querySelectorAll('#faq details')];

    expect(items).toHaveLength(6);
    expect(items.map((item) => item.getAttribute('name'))).toEqual(Array(6).fill('site-faq'));
    expect(items.map((item) => item.hasAttribute('open'))).toEqual([
      true,
      false,
      false,
      false,
      false,
      false,
    ]);
    expect(items[0]?.querySelector('summary')?.textContent).toContain(
      'Quando o jogo será lançado?'
    );
  });

  it('ends the FAQ with how to reach the project, one click from an email', async () => {
    const container = await renderSitePage();

    const last = [...container.querySelectorAll('#faq details')].at(-1) as HTMLElement;

    expect(last.querySelector('summary')?.textContent).toContain('Como falo com vocês?');
    expect(
      within(last).getByRole('link', { name: 'redzonebossgame@gmail.com' }).getAttribute('href')
    ).toBe('mailto:redzonebossgame@gmail.com');
  });

  it('links the project’s email and Instagram in the community section', async () => {
    const container = await renderSitePage();

    const community = [...container.querySelectorAll('main > section')].at(-1) as HTMLElement;

    expect(
      within(community)
        .getByRole('link', { name: 'redzonebossgame@gmail.com' })
        .getAttribute('href')
    ).toBe('mailto:redzonebossgame@gmail.com');
    expect(hrefOf('INSTAGRAM')).toBe('https://www.instagram.com/redzoneboss.game/');
  });

  it('ends with the footer', async () => {
    await renderSitePage();

    const footer = screen.getByRole('contentinfo');

    expect(within(footer).getByRole('img', { name: 'Redzone Boss' })).toBeTruthy();
    expect(within(footer).getByText('© 2026 Redzone Boss. Projeto independente.')).toBeTruthy();
  });

  it('shows no game button while the game is closed', async () => {
    await renderSitePage();

    expect(hrefOf('VER O JOGO')).toBe('#preview');
    expect(
      screen.getAllByRole('link').filter((link) => link.getAttribute('href') === '/play')
    ).toHaveLength(0);
  });

  it('puts the game button in the header and in place of “Ver o jogo” once the game is open', async () => {
    const container = await renderSitePage({ hasSession: false });
    settleStreamed(container);

    const header = container.querySelector('header') as HTMLElement;
    const top = container.querySelector('section#top') as HTMLElement;

    expect(within(header).getByRole('link', { name: 'Jogar' }).getAttribute('href')).toBe('/play');
    expect(within(top).getByRole('link', { name: 'Jogar' }).getAttribute('href')).toBe('/play');
    expect(screen.queryByRole('link', { name: 'VER O JOGO' })).toBeNull();
  });

  it('says “Continuar” in both places to a player with a session', async () => {
    settleStreamed(await renderSitePage({ hasSession: true }));

    expect(screen.getAllByRole('link', { name: 'Continuar' })).toHaveLength(2);
    expect(screen.queryByRole('link', { name: 'VER O JOGO' })).toBeNull();
  });

  describe('the highlights area', () => {
    const three: HomeHighlightCard[] = ['Um', 'Dois', 'Três'].map((headline) => ({
      headline,
      sentence: `Frase de ${headline}.`,
      version: '1.5.0',
      deployedAt: '2026-11-25T14:03:00Z',
    }));

    it('sits between the features and the FAQ and shows the highlights', async () => {
      highlights = three;
      const container = await renderSitePage();

      settleStreamed(container);
      const sections = [...container.querySelectorAll('main > section')];

      expect(sections.map((section) => section.id)).toEqual([
        'top',
        'preview',
        '',
        'features',
        'novidades',
        'faq',
        '',
      ]);
      expect(container.querySelector('#novidades')?.textContent).toContain('Frase de Três.');
    });

    it('is today’s page with none: six sections and no NOVIDADES in the header', async () => {
      const container = await renderSitePage();

      expect(
        [...container.querySelectorAll('main > section')].map((section) => section.id)
      ).toEqual(['top', 'preview', '', 'features', 'faq', '']);
      expect(screen.queryByRole('link', { name: 'NOVIDADES' })).toBeNull();
    });

    it('adds NOVIDADES to the header, before FAQ, pointing at the area', async () => {
      highlights = three;
      const container = await renderSitePage();

      const header = container.querySelector('header') as HTMLElement;
      const links = [...header.querySelectorAll('nav a')].map((link) => link.textContent);

      expect(links.slice(0, 4)).toEqual(['PRÉVIA', 'RECURSOS', 'NOVIDADES', 'FAQ']);
      expect(hrefOf('NOVIDADES')).toBe('/#novidades');
      expect(container.querySelector(`#${hrefOf('NOVIDADES')!.slice(2)}`)).not.toBeNull();
    });
  });
});
