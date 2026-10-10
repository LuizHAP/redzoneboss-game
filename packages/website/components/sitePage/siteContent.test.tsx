import type { ReactElement } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { SiteContent } from './siteContent';
import type { SitePageProps } from './types';

import type { Language } from '@/lib/i18n';

let resolveLanguage: (lang: Language) => void = () => undefined;
const readGameButtonState = vi.fn(() => Promise.resolve({ hasSession: false }));

vi.mock('@/lib/getCachedSiteLanguage', () => ({
  getCachedSiteLanguage: () =>
    new Promise<Language>((resolve) => {
      resolveLanguage = resolve;
    }),
}));

vi.mock('@/components/gameButton/readGameButtonState', () => ({
  readGameButtonState: () => readGameButtonState(),
}));

describe('SiteContent', () => {
  beforeEach(() => {
    readGameButtonState.mockClear();
  });

  it('reads the game flag only after the visitor’s language', async () => {
    const page = SiteContent();
    await Promise.resolve();

    expect(readGameButtonState).not.toHaveBeenCalled();

    resolveLanguage('en-US');
    const element = (await page) as ReactElement<SitePageProps>;

    expect(readGameButtonState).toHaveBeenCalledOnce();
    expect(element.props).toEqual({ lang: 'en-US', game: { hasSession: false } });
  });
});
