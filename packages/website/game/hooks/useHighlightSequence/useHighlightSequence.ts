import * as React from 'react';

import { HIGHLIGHT_REPLAY_MS } from '@game/lib/gamePlay/fieldHighlights';
import type { HighlightSequence } from '@game/lib/gamePlay/replayTypes';
import type { FieldHighlight } from '@game/lib/gamePlay/types';

/** The last play's highlights one after the other, a replay each, the last one kept at rest. */
export function useHighlightSequence(highlights: FieldHighlight[]): HighlightSequence {
  const [shown, setShown] = React.useState({ highlights, index: 0, round: 0, resting: false });
  if (shown.highlights !== highlights) {
    setShown({ highlights, index: 0, round: shown.round + 1, resting: false });
  }
  const { index, round, resting } = shown;

  React.useEffect(() => {
    if (resting) return;
    const timer = setTimeout(
      () =>
        setShown((current) =>
          current.index >= current.highlights.length - 1
            ? { ...current, resting: true }
            : { ...current, index: current.index + 1 }
        ),
      HIGHLIGHT_REPLAY_MS
    );
    return () => clearTimeout(timer);
  }, [index, round, resting]);

  return { highlight: highlights[index] ?? null, replayKey: `${round}-${index}`, resting };
}
