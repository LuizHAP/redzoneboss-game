import * as React from 'react';

import { replayMsOf } from '@game/lib/gamePlay/replayLength';
import type { HighlightSequence } from '@game/lib/gamePlay/replayTypes';
import type { FieldHighlight, SimulationSpeed } from '@game/lib/gamePlay/types';

/** The last play's replays in turn, each for its own length, the last one kept at rest. */
export function useHighlightSequence(
  highlights: FieldHighlight[],
  speed?: SimulationSpeed
): HighlightSequence {
  const [shown, setShown] = React.useState({ highlights, index: 0, round: 0, resting: false });
  if (shown.highlights !== highlights) {
    setShown({ highlights, index: 0, round: shown.round + 1, resting: false });
  }
  const { index, round, resting } = shown;
  const highlight = highlights[index] ?? null;
  const length = highlight ? replayMsOf(highlight, speed) : 0;

  React.useEffect(() => {
    if (resting) return;
    const timer = setTimeout(
      () =>
        setShown((current) =>
          current.index >= current.highlights.length - 1
            ? { ...current, resting: true }
            : { ...current, index: current.index + 1 }
        ),
      length
    );
    return () => clearTimeout(timer);
  }, [index, round, resting, length]);

  return { highlight, replayKey: `${round}-${index}`, resting };
}
