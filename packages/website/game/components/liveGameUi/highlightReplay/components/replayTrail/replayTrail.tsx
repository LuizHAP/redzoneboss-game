import type { ReplayLayerProps } from '../../types';

import { trailPoints } from '@game/lib/gamePlay/replayGeometry';
import { segmentProgress } from '@game/lib/gamePlay/replayTimeline';
import type { SceneSegment } from '@game/lib/gamePlay/replayTypes';

/**
 * The path drawn so far, in the color of the team with the ball: a white edge 3 px wider under it
 * and a drop shadow, so any team color reads on the grass; an arc's shadow dashed on the ground.
 */
export function ReplayTrail({
  scene,
  time,
  size,
  scale,
  fieldColorOf,
  filterId,
}: ReplayLayerProps & { filterId: string }) {
  const drawn = scene.segments.flatMap((segment, i) =>
    time < segment.start || segment.width === 0
      ? []
      : [
          {
            segment,
            i,
            ...trailPoints(segment, segmentProgress(segment, time), size, scene.attacksRight),
          },
        ]
  );
  const line = { fill: 'none', strokeLinecap: 'round', strokeLinejoin: 'round' } as const;
  // Round caps on near-zero dashes draw the bounce as a row of dots
  const dotted = (segment: SceneSegment) =>
    segment.kind === 'bounce' ? `0.1 ${7 * scale}` : undefined;

  return (
    <>
      {drawn
        .filter(({ segment }) => segment.arc > 0 && segment.kind !== 'bounce')
        .map(({ i, ground }) => (
          <polyline
            key={`shadow-${i}`}
            data-testid="replay-arc-shadow"
            points={ground}
            fill="none"
            stroke="rgba(0,0,0,0.4)"
            strokeWidth={2 * scale}
            strokeDasharray={`${4 * scale} ${5 * scale}`}
          />
        ))}
      <g data-testid="replay-trail-lines" filter={`url(#${filterId})`}>
        {drawn.map(({ segment, i, trail }) => (
          <polyline
            key={`casing-${i}`}
            data-testid="replay-casing"
            points={trail}
            stroke="#ffffff"
            strokeWidth={(segment.width + 3) * scale}
            strokeDasharray={dotted(segment)}
            {...line}
          />
        ))}
        {drawn.map(({ segment, i, trail }) => (
          <polyline
            key={`segment-${i}`}
            data-testid="replay-segment"
            data-kind={segment.kind}
            points={trail}
            stroke={fieldColorOf(segment.team)}
            strokeWidth={segment.width * scale}
            strokeDasharray={dotted(segment)}
            {...line}
          />
        ))}
      </g>
    </>
  );
}
