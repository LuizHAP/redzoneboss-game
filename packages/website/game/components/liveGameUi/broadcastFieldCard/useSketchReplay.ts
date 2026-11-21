import { useEffect, useState } from 'react';

import { replayRunOf, type SketchRun } from '@game/lib/gamePlay/playSketch/sketchTiming';
import type { HighlightSequence } from '@game/lib/gamePlay/replayTypes';

import { trackEvent } from '@/lib/analytics/trackEvent';

interface Asked {
  run: SketchRun;
  /** The play it replays: a new play on the field drops it */
  playKey: string;
  count: number;
}

/** The coach's replay of the last play with players, holding the next snap while it runs. */
export function useSketchReplay(sequence: HighlightSequence, onHold?: (ms: number) => void) {
  const [slow, setSlow] = useState(false);
  const [asked, setAsked] = useState<Asked | null>(null);
  const sketch = sequence.highlight?.sketch;
  const current = asked?.playKey === sequence.replayKey ? asked : null;

  useEffect(() => {
    if (current === null) return undefined;
    const timer = setTimeout(() => setAsked(null), current.run.duration);
    return () => clearTimeout(timer);
  }, [current]);

  const replay = () => {
    const run = replayRunOf(slow);
    onHold?.(run.duration);
    setAsked({ run, playKey: sequence.replayKey, count: (asked?.count ?? 0) + 1 });
    trackEvent('live_play_replayed', {
      speed: slow ? 'slow' : 'normal',
      play_type: sketch?.air ? 'pass' : 'run',
    });
    trackEvent('feature_used', { feature: 'live.replay' });
  };

  return {
    available: sketch !== undefined,
    slow,
    run: current?.run ?? null,
    count: current?.count ?? 0,
    replaying: current !== null,
    replay,
    toggleSlow: () => setSlow((s) => !s),
  };
}
