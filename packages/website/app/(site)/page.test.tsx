import fs from 'node:fs';
import path from 'node:path';

import { renderToString } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

import Home, { metadata } from './page';

vi.mock('@/components/gameButton/readGameButtonState', () => ({
  readGameButtonState: () => new Promise(() => undefined),
}));
vi.mock('@/components/highlightsSection/readHomeHighlights', () => ({
  readHomeHighlights: () => new Promise(() => undefined),
}));
vi.mock('@/components/signupForm/signupForm', () => ({
  SignupForm: () => <form aria-label="signup form" />,
}));
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn() }),
  usePathname: () => '/',
}));
vi.mock('posthog-js/react', () => ({ usePostHog: () => undefined }));

describe('the home page metadata', () => {
  it('is in Portuguese, with the design’s lede as the description', () => {
    expect(metadata.title).toBe('Redzone Boss - O Simulador de Estratégia do Futebol Americano');
    expect(metadata.description).toMatch(/^Um simulador de gestão de futebol americano/);
    expect(metadata.openGraph).toMatchObject({
      type: 'website',
      locale: 'pt_BR',
      url: 'https://redzoneboss.com',
      siteName: 'Redzone Boss',
      title: metadata.title,
      description: metadata.description,
    });
    expect(metadata.openGraph).not.toHaveProperty('alternateLocale');
    expect(metadata.twitter).toMatchObject({ card: 'summary_large_image', title: metadata.title });
  });

  it('shares the brand image, 1200 by 630', () => {
    const image = {
      url: '/brand/share-pt.png',
      width: 1200,
      height: 630,
      alt: 'Redzone Boss: Chame as jogadas. Comande a franquia.',
    };
    const png = fs.readFileSync(path.resolve(__dirname, '../../public/brand/share-pt.png'));

    expect(metadata.openGraph?.images).toEqual([image]);
    expect(metadata.twitter?.images).toEqual([image]);
    expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([1200, 630]);
  });

  it('names the home page as its own canonical address', () => {
    expect(metadata.alternates).toEqual({ canonical: '/' });
  });

  it('carries no keywords meta', () => {
    expect(metadata).not.toHaveProperty('keywords');
  });
});

describe('the home page', () => {
  it('serves its content without waiting for the game flag', () => {
    const html = renderToString(<Home />);

    expect(html).toContain('Chame as jogadas.');
    expect(html).toContain('Um simulador de gestão de futebol americano');
    expect(html).toContain('aria-label="signup form"');
    expect(html).toContain('Do escritório à beira do campo');
    expect(html).toMatch(/href="#preview"[^>]*>VER O JOGO</);
    expect(html).not.toContain('href="/play"');
  });

  it('serves its content without waiting for the highlights, and shows no NOVIDADES', () => {
    const html = renderToString(<Home />);

    expect(html).toContain('Do escritório à beira do campo');
    expect(html).toContain('FAQ');
    expect(html).not.toContain('/#novidades');
  });
});
