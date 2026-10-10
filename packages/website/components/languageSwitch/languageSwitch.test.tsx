// @vitest-environment jsdom
import { cleanup, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { LanguageSwitch } from './languageSwitch';

vi.mock('@/lib/setLanguage', () => ({ setLanguage: vi.fn() }));

afterEach(cleanup);

describe('LanguageSwitch', () => {
  it('offers both languages and marks the current one', () => {
    render(<LanguageSwitch lang="pt-BR" />);

    const group = screen.getByRole('group', { name: 'Idioma' });
    const pt = within(group).getByRole('button', { name: 'PT' });
    const en = within(group).getByRole('button', { name: 'EN' });

    expect([pt.getAttribute('name'), pt.getAttribute('value')]).toEqual(['lang', 'pt-BR']);
    expect([en.getAttribute('name'), en.getAttribute('value')]).toEqual(['lang', 'en-US']);
    expect(pt.getAttribute('aria-pressed')).toBe('true');
    expect(en.getAttribute('aria-pressed')).toBe('false');
  });

  it('marks English in English', () => {
    render(<LanguageSwitch lang="en-US" />);

    const group = screen.getByRole('group', { name: 'Language' });

    expect(within(group).getByRole('button', { name: 'EN' }).getAttribute('aria-pressed')).toBe(
      'true'
    );
  });

  it('submits the choice to the server', () => {
    render(<LanguageSwitch lang="pt-BR" />);

    const form = screen.getByRole('group', { name: 'Idioma' }).closest('form');
    const en = screen.getByRole('button', { name: 'EN' });

    expect(en.getAttribute('type')).toBe('submit');
    expect(form).not.toBeNull();
  });
});
