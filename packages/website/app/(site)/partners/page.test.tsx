import fs from 'node:fs';
import path from 'node:path';

import { renderToString } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import PartnersPage, { metadata } from './page';

const html = renderToString(<PartnersPage />);
const text = html.replace(/<[^>]+>/g, ' ');

describe('the partner page', () => {
  it('explains who it is for, what partners get and what is asked', () => {
    for (const heading of [
      'Para quem é',
      'O que você ganha',
      'O que pedimos',
      'As regras',
      'Como funciona o seu link',
    ]) {
      expect(text).toContain(heading);
    }
    expect(text).toContain('#publi');
    expect(text).toContain('sem sorteio');
    expect(text).toContain('redzoneboss.com/?ref=');
  });

  it('offers media kit files that exist', () => {
    const downloads = [...html.matchAll(/href="(\/[^"]+)" download=""/g)].map((match) => match[1]);

    expect(downloads).toEqual([
      '/brand/wordmark-dark.svg',
      '/brand/wordmark-light.svg',
      '/brand/icon.svg',
      '/brand/share-pt.png',
      '/hqPreview.webp',
    ]);
    for (const file of downloads) {
      expect(fs.existsSync(path.join(__dirname, '../../../public', file ?? ''))).toBe(true);
    }
    expect(text).toContain('Textos prontos');
  });

  it('holds the application form', () => {
    expect(html).toContain('ENVIAR CANDIDATURA');
  });

  it('names no real league mark and no price', () => {
    expect(text).not.toMatch(/NFL|\bAFC\b|\bNFC\b|Super Bowl|R\$/);
  });

  it('sits between the site header and the footer', () => {
    expect(html).toMatch(/^<header[\s\S]*<main>[\s\S]*<\/main><footer/);
  });

  it('has its own title and address', () => {
    expect(metadata.title).toBe('Programa de parceiros · Redzone Boss');
    expect(metadata.alternates).toEqual({ canonical: '/partners' });
  });
});
