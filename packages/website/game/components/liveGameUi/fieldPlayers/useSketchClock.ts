import { useEffect, useState } from 'react';

import { momentOf, type SketchRun } from '@game/lib/gamePlay/playSketch/sketchTiming';

function prefersReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true
  );
}

/**
 * The moment of the play to draw: running from the run's start to 1 each time `playKey` changes,
 * or the end frame when `still`, with no run, or when the viewer prefers reduced motion.
 */
export function useSketchClock(run: SketchRun | null, playKey: string, still: boolean): number {
  const [tick, setTick] = useState<{ key: string; moment: number } | null>(null);
  const from = run?.from;
  const duration = run?.duration;
  const animated =
    !still && from !== undefined && duration !== undefined && !prefersReducedMotion();

  useEffect(() => {
    if (!animated || from === undefined || duration === undefined) return undefined;
    const playRun = { from, duration };
    const start = performance.now();
    let frame = 0;
    const step = (now: number) => {
      const moment = momentOf(playRun, now - start);
      setTick({ key: playKey, moment });
      if (moment < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [animated, playKey, from, duration]);

  if (!animated) return 1;
  return tick?.key === playKey ? tick.moment : (from ?? 1);
}
