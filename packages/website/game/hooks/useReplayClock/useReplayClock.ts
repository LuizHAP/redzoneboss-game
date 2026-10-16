import * as React from 'react';

/**
 * Milliseconds since the replay began, frame by frame, held at `end`. A still replay stays at 0
 * and jumps to `end` when its time is up; one that has ended stays there whatever the motion asks.
 */
export function useReplayClock(end: number, still = false): number {
  const [time, setTime] = React.useState(0);
  const ended = time >= end;

  React.useEffect(() => {
    if (ended) return;
    if (still) {
      const timer = setTimeout(() => setTime(end), end);
      return () => clearTimeout(timer);
    }
    const start = performance.now();
    let frame = requestAnimationFrame(function tick() {
      const elapsed = Math.min(end, performance.now() - start);
      setTime(elapsed);
      if (elapsed < end) frame = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(frame);
  }, [end, still, ended]);

  return time;
}
