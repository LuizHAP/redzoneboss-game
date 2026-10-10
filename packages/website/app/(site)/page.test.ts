import { beforeEach, describe, expect, it, vi } from 'vitest';

import { generateMetadata } from './page';

import type { Language } from '@/lib/i18n';

let lang: Language = 'pt-BR';

vi.mock('@/lib/i18nContext', () => ({
  getSiteLanguage: () => Promise.resolve(lang),
}));

describe('the home page metadata', () => {
  beforeEach(() => {
    lang = 'pt-BR';
  });

  it('is in Portuguese for a Portuguese visitor', async () => {
    const metadata = await generateMetadata();

    expect(metadata.title).toBe('Redzone Boss - O Simulador de Estratégia do Futebol Americano');
    expect(metadata.description).toMatch(/^Redzone Boss é uma simulação/);
    expect(metadata.openGraph).toMatchObject({
      locale: 'pt_BR',
      alternateLocale: 'en_US',
      title: metadata.title,
      siteName: 'Redzone Boss',
      type: 'website',
    });
    expect(metadata.twitter).toMatchObject({ card: 'summary_large_image', title: metadata.title });
  });

  it('is in English for an English visitor', async () => {
    lang = 'en-US';

    const metadata = await generateMetadata();

    expect(metadata.title).toBe('Redzone Boss - The Gridiron Strategy Simulator');
    expect(metadata.description).toMatch(/^Redzone Boss is a deep-dive/);
    expect(metadata.openGraph).toMatchObject({ locale: 'en_US', alternateLocale: 'pt_BR' });
  });
});
