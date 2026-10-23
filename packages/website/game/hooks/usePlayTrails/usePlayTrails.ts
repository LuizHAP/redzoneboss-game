import * as React from 'react';

import { nextTrails } from '@game/lib/gamePlay/playTrails';
import type { HighlightSequence } from '@game/lib/gamePlay/replayTypes';
import type { FieldHighlight } from '@game/lib/gamePlay/types';

export interface PlayTrail {
  /** The replay it was shown in, so a trail keeps its element, and its fade, as it ages */
  key: string;
  highlight: FieldHighlight;
}

/** The trails of the drive's earlier plays, kept as each new replay takes the field. */
export function usePlayTrails({ highlight, replayKey }: HighlightSequence): PlayTrail[] {
  const [state, setState] = React.useState({
    replayKey,
    shown: highlight,
    trails: [] as PlayTrail[],
  });
  if (state.replayKey !== replayKey) {
    const kept = highlight
      ? nextTrails(
          state.trails.map((trail) => trail.highlight),
          state.shown,
          highlight
        )
      : [];
    const keys = [state.replayKey, ...state.trails.map((trail) => trail.key)];
    setState({
      replayKey,
      shown: highlight,
      trails: kept.map((trail, i) => ({ key: keys[i]!, highlight: trail })),
    });
  }
  return state.trails;
}
