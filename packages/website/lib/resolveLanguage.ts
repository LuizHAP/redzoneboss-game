import type { Language } from '@/lib/i18n';

export const SITE_LANGUAGE_COOKIE = 'site-lang';

export function isLanguage(value: unknown): value is Language {
  return value === 'pt-BR' || value === 'en-US';
}

export function resolveLanguage(choice: string | undefined, acceptLanguage: string): Language {
  if (isLanguage(choice)) {
    return choice;
  }
  return acceptLanguage.toLowerCase().startsWith('pt') ? 'pt-BR' : 'en-US';
}
