'use server';

import { cookies } from 'next/headers';

import { isLanguage, SITE_LANGUAGE_COOKIE } from '@/lib/resolveLanguage';

const ONE_YEAR_IN_SECONDS = 60 * 60 * 24 * 365;

export async function setLanguage(form: FormData): Promise<void> {
  const lang = form.get('lang');
  if (!isLanguage(lang)) {
    return;
  }

  const cookieStore = await cookies();
  cookieStore.set(SITE_LANGUAGE_COOKIE, lang, {
    path: '/',
    maxAge: ONE_YEAR_IN_SECONDS,
    sameSite: 'lax',
    httpOnly: true,
  });
}
