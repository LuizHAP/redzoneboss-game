import { beforeEach, describe, expect, it, vi } from 'vitest';

import { getSiteLanguage } from './i18nContext';

let cookieValue: string | undefined;
let acceptLanguage = '';

vi.mock('next/headers', () => ({
  cookies: () =>
    Promise.resolve({
      get: (name: string) =>
        name === 'site-lang' && cookieValue !== undefined ? { value: cookieValue } : undefined,
    }),
  headers: () => Promise.resolve(new Headers({ 'accept-language': acceptLanguage })),
}));

describe('getSiteLanguage', () => {
  beforeEach(() => {
    cookieValue = undefined;
    acceptLanguage = '';
  });

  it('reads the visitor’s choice from the cookie', async () => {
    cookieValue = 'en-US';
    acceptLanguage = 'pt-BR';

    await expect(getSiteLanguage()).resolves.toBe('en-US');
  });

  it('reads the browser’s language without a choice', async () => {
    acceptLanguage = 'pt-BR,pt;q=0.9';

    await expect(getSiteLanguage()).resolves.toBe('pt-BR');
  });
});
