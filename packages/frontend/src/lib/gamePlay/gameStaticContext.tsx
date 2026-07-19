/**
 * Slice 1 — static game data.
 *
 * Update frequency: set once per game (init / coin toss / kickoff), so
 * effectively < 1 update per minute. Consumers are components that only
 * display fixed game identity: team names, cities, abbreviations, colors,
 * logos, the week number, and the background-game slate.
 *
 * 04-BASELINE.md measured these consumers re-rendering ~53-61 times per
 * minute at "Fast" speed while they lived on the monolithic context, purely
 * because unrelated live state changed. Reading them from this slice instead
 * removes that coupling.
 *
 * The value object reference is produced and memoized by
 * `gamePlayProvider.tsx`; this module only publishes it.
 */

import { createContextFactory } from './createContextFactory';
import type { GameStaticState } from './types';

export const [GameStaticProvider, useGameStatic] =
  createContextFactory<GameStaticState>('GameStatic');
