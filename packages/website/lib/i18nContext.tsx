import { cookies, headers } from 'next/headers';

import type { Language } from '@/lib/i18n';
import { resolveLanguage, SITE_LANGUAGE_COOKIE } from '@/lib/resolveLanguage';

export async function getSiteLanguage(): Promise<Language> {
  const [cookieStore, headersList] = await Promise.all([cookies(), headers()]);
  return resolveLanguage(
    cookieStore.get(SITE_LANGUAGE_COOKIE)?.value,
    headersList.get('accept-language') ?? ''
  );
}
