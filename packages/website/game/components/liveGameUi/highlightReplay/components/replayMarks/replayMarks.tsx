import type { ReplayLayerProps } from '../../types';
import { MarkShape } from '../markShape/markShape';

import { toScreen } from '@game/lib/gamePlay/replayGeometry';
import { markProgress } from '@game/lib/gamePlay/replayTimeline';

/** The marks the ball has reached, each coming in over 160 ms; the posts' ring closes in. */
export function ReplayMarks({ scene, time, size, scale, fieldColorOf }: ReplayLayerProps) {
  return (
    <>
      {scene.marks
        .filter((mark) => time >= mark.time)
        .map((mark, i) => {
          const progress = markProgress(mark.time, time);
          const { x, y } = toScreen(mark.at, size, scene.attacksRight);
          const grow =
            (mark.kind === 'posts' ? 1.6 - 0.6 * progress : 0.5 + 0.5 * progress) * scale;
          return (
            <g
              key={`${mark.kind}-${i}`}
              data-testid={`replay-mark-${mark.kind}`}
              transform={`translate(${x.toFixed(1)},${y.toFixed(1)}) scale(${grow.toFixed(3)})`}
              opacity={progress}
            >
              <MarkShape kind={mark.kind} color={fieldColorOf(mark.team)} age={time - mark.time} />
            </g>
          );
        })}
    </>
  );
}
