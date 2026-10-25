/**
 * ThemeSwitcher Component Tests
 */

import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';

import { ThemeSwitcher } from './themeSwitcher';

import { SiteThemeProvider } from '@game/__tests__/utils/siteThemeProvider';

const trackEvent = vi.fn();
vi.mock('@/lib/analytics/trackEvent', () => ({
  trackEvent: (...args: unknown[]) => trackEvent(...args),
}));

describe('ThemeSwitcher', () => {
  beforeEach(() => {
    localStorage.clear();
    document.documentElement.classList.remove('light', 'dark');
  });

  afterEach(() => {
    localStorage.clear();
    document.documentElement.classList.remove('light', 'dark');
  });

  const renderWithProvider = (theme: 'light' | 'dark' | 'system' = 'light') => {
    localStorage.setItem('theme', theme);
    return render(
      <SiteThemeProvider>
        <ThemeSwitcher />
      </SiteThemeProvider>
    );
  };

  it('should render theme switcher select', () => {
    renderWithProvider();

    const select = screen.getByRole('combobox');
    expect(select).toBeInTheDocument();
  });

  it('should have custom className on trigger', () => {
    const { container } = renderWithProvider();

    const select = container.querySelector('.h-8');
    expect(select).toBeInTheDocument();
  });

  it('should have w-24 width class', () => {
    const { container } = renderWithProvider();

    const select = container.querySelector('.w-24');
    expect(select).toBeInTheDocument();
  });

  it('should have text-xs className', () => {
    const { container } = renderWithProvider();

    const select = container.querySelector('.text-xs');
    expect(select).toBeInTheDocument();
  });

  it('should have border-input className', () => {
    const { container } = renderWithProvider();

    const select = container.querySelector('.border-input');
    expect(select).toBeInTheDocument();
  });

  it('should have bg-background className', () => {
    const { container } = renderWithProvider();

    const select = container.querySelector('.bg-background');
    expect(select).toBeInTheDocument();
  });

  it('should render Sun icon for light option', async () => {
    renderWithProvider();

    // Open the select
    const select = screen.getByRole('combobox');
    fireEvent.click(select);

    // Check if Sun icon is present by checking for lucide-sun class
    const sunIcon = document.body.querySelector('.lucide-sun');
    expect(sunIcon).toBeInTheDocument();
  });

  it('should render Moon icon for dark option', async () => {
    renderWithProvider();

    // Open the select
    const select = screen.getByRole('combobox');
    fireEvent.click(select);

    // Check if Moon icon is present by checking for lucide-moon class
    const moonIcon = document.body.querySelector('.lucide-moon');
    expect(moonIcon).toBeInTheDocument();
  });

  it('counts a theme change as the header theme switch being used', () => {
    renderWithProvider();

    fireEvent.click(screen.getByRole('combobox'));
    fireEvent.click(screen.getByRole('option', { name: 'Dark' }));

    expect(trackEvent).toHaveBeenCalledWith('feature_used', { feature: 'header.theme_switch' });
  });

  it('should render Monitor icon for system option', async () => {
    renderWithProvider();

    // Open the select
    const select = screen.getByRole('combobox');
    fireEvent.click(select);

    // Check if Monitor icon is present by checking for lucide-monitor class
    const monitorIcon = document.body.querySelector('.lucide-monitor');
    expect(monitorIcon).toBeInTheDocument();
  });
});
