/**
 * ThemeProvider Component Tests
 */

import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';

import { ThemeProvider, useTheme } from './themeProvider';

describe('ThemeProvider', () => {
  beforeEach(() => {
    // Clear localStorage before each test
    localStorage.clear();
    // Clear document classes
    document.documentElement.classList.remove('light', 'dark');
  });

  afterEach(() => {
    localStorage.clear();
    document.documentElement.classList.remove('light', 'dark');
  });

  it('should provide theme context to children', () => {
    const TestComponent = () => {
      const { theme, setTheme, resolvedTheme } = useTheme();
      return (
        <div>
          <span data-testid="theme">{theme}</span>
          <span data-testid="resolved">{resolvedTheme}</span>
          <button onClick={() => setTheme('dark')}>Set Dark</button>
        </div>
      );
    };

    render(
      <ThemeProvider defaultTheme="light">
        <TestComponent />
      </ThemeProvider>
    );

    expect(screen.getByTestId('theme')).toHaveTextContent('light');
    expect(screen.getByTestId('resolved')).toHaveTextContent('light');
  });

  it('should throw error when useTheme is used outside provider', () => {
    const TestComponent = () => {
      try {
        useTheme();
        return <div>No error</div>;
      } catch (error) {
        return <div>Error: {(error as Error).message}</div>;
      }
    };

    render(<TestComponent />);

    expect(screen.getByText(/useTheme must be used within a ThemeProvider/)).toBeInTheDocument();
  });

  it('should apply light theme class to document', async () => {
    const TestComponent = () => {
      useTheme();
      return <div>Test</div>;
    };

    render(
      <ThemeProvider defaultTheme="light">
        <TestComponent />
      </ThemeProvider>
    );

    // Wait for effects to run
    await new Promise((resolve) => setTimeout(resolve, 50));

    expect(document.documentElement.classList.contains('light')).toBe(true);
    expect(document.documentElement.classList.contains('dark')).toBe(false);
  });

  it('should apply dark theme class to document', async () => {
    const TestComponent = () => {
      useTheme();
      return <div>Test</div>;
    };

    render(
      <ThemeProvider defaultTheme="dark">
        <TestComponent />
      </ThemeProvider>
    );

    // Wait for effects to run
    await new Promise((resolve) => setTimeout(resolve, 50));

    expect(document.documentElement.classList.contains('dark')).toBe(true);
    expect(document.documentElement.classList.contains('light')).toBe(false);
  });

  it('should save theme to localStorage when changed', async () => {
    const TestComponent = () => {
      const { setTheme } = useTheme();
      return <button onClick={() => setTheme('dark')}>Set Dark</button>;
    };

    render(
      <ThemeProvider defaultTheme="light">
        <TestComponent />
      </ThemeProvider>
    );

    // Click button to change theme
    fireEvent.click(screen.getByText('Set Dark'));

    // Wait for localStorage to be set
    await new Promise((resolve) => setTimeout(resolve, 100));
    expect(localStorage.getItem('theme')).toBe('dark');
  });

  it('should load theme from localStorage on mount', async () => {
    localStorage.setItem('theme', 'dark');

    const TestComponent = () => {
      const { theme } = useTheme();
      return <span data-testid="theme">{theme}</span>;
    };

    render(
      <ThemeProvider defaultTheme="light">
        <TestComponent />
      </ThemeProvider>
    );

    // Wait for effects to run
    await new Promise((resolve) => setTimeout(resolve, 50));

    expect(screen.getByTestId('theme')).toHaveTextContent('dark');
  });

  it('should resolve system theme to light when prefers light', async () => {
    // Mock matchMedia to return light mode
    vi.stubGlobal('matchMedia', (query: string) => ({
      matches: query !== '(prefers-color-scheme: dark)',
      media: query,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    }));

    const TestComponent = () => {
      const { resolvedTheme } = useTheme();
      return <span data-testid="resolved">{resolvedTheme}</span>;
    };

    render(
      <ThemeProvider defaultTheme="system">
        <TestComponent />
      </ThemeProvider>
    );

    await new Promise((resolve) => setTimeout(resolve, 50));

    expect(screen.getByTestId('resolved')).toHaveTextContent('light');
    expect(document.documentElement.classList.contains('light')).toBe(true);

    vi.unstubAllGlobals();
  });

  it('should resolve system theme to dark when prefers dark', async () => {
    // Mock matchMedia to return dark mode
    vi.stubGlobal('matchMedia', (query: string) => ({
      matches: query === '(prefers-color-scheme: dark)',
      media: query,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    }));

    const TestComponent = () => {
      const { resolvedTheme } = useTheme();
      return <span data-testid="resolved">{resolvedTheme}</span>;
    };

    render(
      <ThemeProvider defaultTheme="system">
        <TestComponent />
      </ThemeProvider>
    );

    await new Promise((resolve) => setTimeout(resolve, 50));

    expect(screen.getByTestId('resolved')).toHaveTextContent('dark');
    expect(document.documentElement.classList.contains('dark')).toBe(true);

    vi.unstubAllGlobals();
  });

  it('should provide defaultTheme as system', async () => {
    const TestComponent = () => {
      const { theme } = useTheme();
      return <span data-testid="theme">{theme}</span>;
    };

    render(
      <ThemeProvider>
        <TestComponent />
      </ThemeProvider>
    );

    await new Promise((resolve) => setTimeout(resolve, 50));

    expect(screen.getByTestId('theme')).toHaveTextContent('system');
  });

  it('should accept custom defaultTheme', async () => {
    const TestComponent = () => {
      const { theme } = useTheme();
      return <span data-testid="theme">{theme}</span>;
    };

    render(
      <ThemeProvider defaultTheme="dark">
        <TestComponent />
      </ThemeProvider>
    );

    await new Promise((resolve) => setTimeout(resolve, 50));

    expect(screen.getByTestId('theme')).toHaveTextContent('dark');
  });
});
