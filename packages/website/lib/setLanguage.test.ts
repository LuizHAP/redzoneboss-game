import { beforeEach, describe, expect, it, vi } from 'vitest';

import { setLanguage } from './setLanguage';

const set = vi.fn();

vi.mock('next/headers', () => ({
  cookies: () => Promise.resolve({ set }),
}));

function formWith(lang: string): FormData {
  const form = new FormData();
  form.set('lang', lang);
  return form;
}

describe('setLanguage', () => {
  beforeEach(() => {
    set.mockClear();
  });

  it('remembers the chosen language for a year', async () => {
    await setLanguage(formWith('en-US'));

    expect(set).toHaveBeenCalledWith('site-lang', 'en-US', {
      path: '/',
      maxAge: 60 * 60 * 24 * 365,
      sameSite: 'lax',
      httpOnly: true,
    });
  });

  it('refuses anything but the two languages', async () => {
    await setLanguage(formWith('fr-FR'));
    await setLanguage(new FormData());

    expect(set).not.toHaveBeenCalled();
  });
});
