import type { HomeHighlightCard } from './types';

import type { ReleaseHighlights } from '@game/server/data/releases/types';

const HOME_RELEASE_WINDOW = 5;
const HOME_HIGHLIGHT_LIMIT = 3;

export function selectHomeHighlights(releases: ReleaseHighlights[]): HomeHighlightCard[] {
  const taken = new Set<string>();
  const cards: HomeHighlightCard[] = [];
  for (const { version, deployedAt, highlights } of releases.slice(0, HOME_RELEASE_WINDOW)) {
    for (const { headline, sentence } of highlights) {
      const key = headline.trim();
      if (taken.has(key)) continue;
      taken.add(key);
      cards.push({ headline, sentence, version, deployedAt });
    }
  }
  return cards.slice(0, HOME_HIGHLIGHT_LIMIT);
}
