import { useTheme } from 'next-themes';
import { useCallback } from 'react';

import { readableTeamColor } from './readableTeamColor';

export type TeamTextSurface = string | { light: string; dark: string };

/**
 * Turns a team's color into a text color that reads on the current theme, or on `surface` when the
 * text sits on a panel of its own (one hex, or one per theme). `tint` is the opacity of the team's
 * own color laid behind the text. Until the theme is known it reads as on the dark theme, the
 * game's default look.
 */
export function useTeamTextColor() {
  const { resolvedTheme } = useTheme();
  const theme = resolvedTheme === 'light' ? 'light' : 'dark';
  return useCallback(
    (
      color: string | null | undefined,
      surface?: TeamTextSurface,
      tint?: number
    ): string | undefined => {
      if (color == null || color === '') return undefined;
      const background =
        surface === undefined ? theme : typeof surface === 'string' ? surface : surface[theme];
      return readableTeamColor(color, background, tint);
    },
    [theme]
  );
}
