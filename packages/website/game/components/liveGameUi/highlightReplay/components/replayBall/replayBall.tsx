import { FootballShape } from '../../../footballShape/footballShape';
import type { ReplayLayerProps } from '../../types';

import { arcHeight, ballAngle, poseAt } from '@game/lib/gamePlay/replayGeometry';
import { segmentProgress } from '@game/lib/gamePlay/replayTimeline';

const DIMMED = 0.65;

/**
 * The ball on its path: turned the way it travels, growing to 160% at the top of an arc with its
 * shadow on the ground, a kick turning end over end; parked where it stopped.
 */
export function ReplayBall({ scene, time, size, scale }: ReplayLayerProps) {
  const segment = scene.segments.filter(({ start }) => time >= start).at(-1) ?? scene.segments[0];
  if (!segment) return null;

  const u = segmentProgress(segment, time);
  const pose = poseAt(segment, u, size, scene.attacksRight);
  const top = arcHeight(segment, size, scene.attacksRight);
  const grow = (top > 0 ? 1 + (0.6 * pose.lift) / top : 1) * scale;
  const spin =
    segment.kind === 'kick' && u < 1 ? 0.35 + 0.65 * Math.abs(Math.cos(u * Math.PI * 7)) : 1;
  const angle = ballAngle(segment, u, size, scene.attacksRight);
  const stopped = time >= scene.stop;

  return (
    <>
      {pose.lift > 1.5 && (
        <ellipse
          data-testid="ball-shadow"
          cx={pose.ground.x}
          cy={pose.ground.y}
          rx={6 * scale}
          ry={3 * scale}
          fill="rgba(0,0,0,0.42)"
        />
      )}
      <g
        data-testid="highlight-ball"
        transform={`translate(${pose.x.toFixed(1)},${pose.y.toFixed(1)}) rotate(${angle.toFixed(1)}) scale(${(grow * spin).toFixed(3)},${grow.toFixed(3)})`}
        opacity={stopped && scene.dimBall ? DIMMED : 1}
      >
        <FootballShape />
      </g>
    </>
  );
}
