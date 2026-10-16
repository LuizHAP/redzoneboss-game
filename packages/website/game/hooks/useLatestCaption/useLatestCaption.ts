import * as React from 'react';

import type { FieldHighlight, PlayCaption } from '@game/lib/gamePlay/types';

/** The caption of the play on the field, the last one kept through a quarter's end. */
export function useLatestCaption(highlight: FieldHighlight | null): PlayCaption | null {
  const [latest, setLatest] = React.useState<PlayCaption | null>(highlight?.caption ?? null);
  const caption = highlight?.caption;
  if (caption !== undefined && caption !== latest) setLatest(caption);
  return caption ?? latest;
}
