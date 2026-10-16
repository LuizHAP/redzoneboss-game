import { useTheme } from 'next-themes';
import { useCallback } from 'react';

import { markColor } from './markColor';

import type { TeamInfo } from '@game/lib/gamePlay/types';

/** The broadcast's panel in each theme, `--bc-raised` in globals.css */
const PANELS = { light: '#fbf7f6', dark: '#1a0a0a' } as const;

/** A team's color for the bars and borders on the broadcast's panels, in the current theme. */
export function useTeamMarkColor() {
  const { resolvedTheme } = useTheme();
  const panel = PANELS[resolvedTheme === 'light' ? 'light' : 'dark'];
  return useCallback((team: TeamInfo) => markColor(team.primaryColor, panel), [panel]);
}
