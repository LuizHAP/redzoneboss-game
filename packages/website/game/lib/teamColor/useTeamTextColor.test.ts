import { renderHook } from '@testing-library/react';
import { useTheme } from 'next-themes';
import { describe, expect, it, vi } from 'vitest';

import { contrastRatio, THEME_SURFACES } from './readableTeamColor';
import { useTeamTextColor } from './useTeamTextColor';

vi.mock('next-themes', () => ({ useTheme: vi.fn() }));

function textColorOn(
  resolvedTheme: string | undefined,
  color: string,
  surface?: string | { light: string; dark: string }
) {
  vi.mocked(useTheme).mockReturnValue({ resolvedTheme } as ReturnType<typeof useTheme>);
  const { result } = renderHook(() => useTeamTextColor());
  return result.current(color, surface);
}

describe('useTeamTextColor', () => {
  it("reads the theme: the Jets' white darkens on the light theme", () => {
    const color = textColorOn('light', '#FFFFFF')!;

    expect(contrastRatio(color, THEME_SURFACES.light)).toBeGreaterThanOrEqual(4.5);
  });

  it("reads the theme: the Packers' green lightens on the dark theme", () => {
    const color = textColorOn('dark', '#203731')!;

    expect(contrastRatio(color, THEME_SURFACES.dark)).toBeGreaterThanOrEqual(4.5);
  });

  it('reads as on the dark theme until the theme is known', () => {
    expect(textColorOn(undefined, '#203731')).toBe(textColorOn('dark', '#203731'));
  });

  it("checks against a panel's own color when given one", () => {
    const color = textColorOn('light', '#002244', '#000000')!;

    expect(contrastRatio(color, '#000000')).toBeGreaterThanOrEqual(4.5);
  });

  it('gives nothing for a missing color', () => {
    expect(textColorOn('dark', '')).toBeUndefined();
  });

  it("picks the panel's color for the current theme when it differs by theme", () => {
    const panel = { light: '#999999', dark: '#0a0a0a' };

    expect(
      contrastRatio(textColorOn('light', '#203731', panel)!, '#999999')
    ).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(textColorOn('dark', '#203731', panel)!, '#0a0a0a')).toBeGreaterThanOrEqual(
      4.5
    );
  });
});
