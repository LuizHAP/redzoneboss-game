import { useEffect, useState } from 'react';

import { replayRunOf, type SketchRun } from '@game/lib/gamePlay/playSketch/sketchTiming';
import type { HighlightSequence } from '@game/lib/gamePlay/replayTypes';
import type { FieldHighlight } from '@game/lib/gamePlay/types';

import { trackEvent } from '@/lib/analytics/trackEvent';

interface Asked {
  run: SketchRun;
  /** The play it replays: a newer play with players drops it */
  highlight: FieldHighlight;
  count: number;
}

/**
 * The coach's replay of the last play the field drew with players, kept while tries, kickoffs and
 * kicks go by, holding the next snap while it runs.
 */
export function useSketchReplay(sequence: HighlightSequence, onHold?: (ms: number) => void) {
  const [slow, setSlow] = useState(false);
  const [kept, setKept] = useState<FieldHighlight | null>(null);
  const [asked, setAsked] = useState<Asked | null>(null);
  const shown = sequence.highlight;
  if (shown?.sketch && !shown.followUp && shown !== kept) setKept(shown);
  const current = asked !== null && asked.highlight === kept ? asked : null;

  useEffect(() => {
    if (current === null) return undefined;
    const timer = setTimeout(() => setAsked(null), current.run.duration);
    return () => clearTimeout(timer);
  }, [current]);

  const replay = () => {
    if (kept === null) return;
    const run = replayRunOf(slow);
    onHold?.(run.duration);
    setAsked({ run, highlight: kept, count: (asked?.count ?? 0) + 1 });
    trackEvent('live_play_replayed', {
      speed: slow ? 'slow' : 'normal',
      play_type: kept.playType ?? 'unknown',
    });
    trackEvent('feature_used', { feature: 'live.replay' });
  };

  return {
    available: kept !== null,
    slow,
    run: current?.run ?? null,
    count: current?.count ?? 0,
    highlight: current?.highlight ?? null,
    replaying: current !== null,
    replay,
    toggleSlow: () => setSlow((s) => !s),
  };
}
