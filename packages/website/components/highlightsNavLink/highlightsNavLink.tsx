import type { HighlightsNavLinkProps } from './types';

import { HIGHLIGHTS_ANCHOR } from '@/components/highlightsSection/highlightsAnchor';
import { readHomeHighlights } from '@/components/highlightsSection/readHomeHighlights';
import { getSiteCopy } from '@/lib/siteCopy/getSiteCopy';

export async function HighlightsNavLink({ className }: HighlightsNavLinkProps) {
  const highlights = await readHomeHighlights();
  if (highlights.length === 0) return null;

  return (
    <a href={`/#${HIGHLIGHTS_ANCHOR}`} className={className}>
      {getSiteCopy().navNews}
    </a>
  );
}
