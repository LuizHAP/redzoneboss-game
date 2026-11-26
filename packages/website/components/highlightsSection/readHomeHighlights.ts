import { connection } from 'next/server';
import { cache } from 'react';

import { selectHomeHighlights } from './selectHomeHighlights';
import type { HomeHighlightCard } from './types';

import { getLatestHighlights } from '@game/server/data/releases/getLatestReleases';

// Once per request, so the header item and the area agree. The releases cache reads the clock,
// which cacheComponents only allows after request data.
export const readHomeHighlights = cache(async (): Promise<HomeHighlightCard[]> => {
  await connection();
  try {
    return selectHomeHighlights(await getLatestHighlights());
  } catch (error) {
    console.warn(`[releases] ${error instanceof Error ? error.message : String(error)}`);
    return [];
  }
});
