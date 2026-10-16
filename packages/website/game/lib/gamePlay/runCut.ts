import type { PathSegment } from '@endzone/shared/types/playPath';

import type { SceneSegment } from './replayTypes';

const TOWARD = { left: -1, middle: 0, right: 1 } as const;

/**
 * A run's drawing: lined up a little to its side, straight at the line, then bending into its
 * cut; to the offense's left or right, or a short drift up the middle. Lanes run from the
 * offense's left sideline (0) to its right (1).
 */
export function runCut(
  run: PathSegment,
  side: keyof typeof TOWARD
): Pick<SceneSegment, 'from' | 'to' | 'bend'> {
  const toward = TOWARD[side];
  const lane = 0.5 + 0.03 * toward;
  const end = side === 'middle' ? lane + 0.025 : lane + 0.11 * toward;
  const at = (share: number) => run.from + (run.to - run.from) * share;
  return {
    from: { yard: run.from, lane },
    to: { yard: run.to, lane: end },
    bend: [
      { yard: at(2 / 3), lane },
      { yard: at(6 / 7), lane: lane + 0.025 * toward },
    ],
  };
}
