import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { useTheme } from 'next-themes';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';

import { ThemeSwitcher } from './themeSwitcher';

import { SiteThemeProvider } from '@game/__tests__/utils/siteThemeProvider';

function ResolvedTheme() {
  const { resolvedTheme } = useTheme();
  return <span data-testid="resolved">{resolvedTheme}</span>;
}

function renderSwitcher() {
  return render(
    <SiteThemeProvider>
      <ThemeSwitcher />
      <ResolvedTheme />
    </SiteThemeProvider>
  );
}

function choose(label: 'Light' | 'Dark' | 'System') {
  fireEvent.click(screen.getByRole('combobox'));
  fireEvent.click(screen.getByRole('option', { name: label }));
}

function prefersColorScheme(scheme: 'light' | 'dark') {
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: query === '(prefers-color-scheme: dark)' ? scheme === 'dark' : scheme === 'light',
    media: query,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }));
}

const htmlClasses = () => document.documentElement.classList;

describe('ThemeSwitcher inside the site theme', () => {
  beforeEach(() => {
    localStorage.clear();
    document.documentElement.classList.remove('light', 'dark');
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    localStorage.clear();
    document.documentElement.classList.remove('light', 'dark');
  });

  it('puts the light class on html when Light is chosen', async () => {
    localStorage.setItem('theme', 'dark');
    renderSwitcher();

    choose('Light');

    await waitFor(() => expect(htmlClasses().contains('light')).toBe(true));
    expect(htmlClasses().contains('dark')).toBe(false);
  });

  it('puts the dark class on html when Dark is chosen', async () => {
    renderSwitcher();

    choose('Dark');

    await waitFor(() => expect(htmlClasses().contains('dark')).toBe(true));
    expect(htmlClasses().contains('light')).toBe(false);
  });

  it('saves the choice to localStorage under theme', async () => {
    localStorage.setItem('theme', 'light');
    renderSwitcher();

    choose('Dark');

    await waitFor(() => expect(localStorage.getItem('theme')).toBe('dark'));
  });

  it('loads the saved choice on mount', () => {
    localStorage.setItem('theme', 'dark');

    renderSwitcher();

    expect(screen.getByRole('combobox')).toHaveTextContent('Dark');
  });

  it('follows a light system preference', async () => {
    prefersColorScheme('light');

    renderSwitcher();

    await waitFor(() => expect(htmlClasses().contains('light')).toBe(true));
    expect(screen.getByTestId('resolved')).toHaveTextContent('light');
  });

  it('follows a dark system preference', async () => {
    prefersColorScheme('dark');

    renderSwitcher();

    await waitFor(() => expect(htmlClasses().contains('dark')).toBe(true));
    expect(screen.getByTestId('resolved')).toHaveTextContent('dark');
  });

  it('starts on System when nothing is saved', () => {
    renderSwitcher();

    expect(screen.getByRole('combobox')).toHaveTextContent('System');
  });
});
