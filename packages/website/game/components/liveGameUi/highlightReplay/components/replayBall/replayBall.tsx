import { FootballShape } from '../../../footballShape/footballShape';
import type { ReplayLayerProps } from '../../types';

import { holderAt } from '@game/lib/gamePlay/possession';
import { arcHeight, ballAngle, poseAt } from '@game/lib/gamePlay/replayGeometry';
import { segmentProgress } from '@game/lib/gamePlay/replayTimeline';

const DIMMED = 0.65;
const RING_RADIUS = 11;

/**
 * The ball on its path: turned the way it travels, growing to 160% at the top of an arc with its
 * shadow on the ground, a kick turning end over end; parked where it stopped. A ring in the color
 * of the team that has it switches where the ball changes hands.
 */
export function ReplayBall({ scene, time, size, scale, fieldColorOf }: ReplayLayerProps) {
  const segment = scene.segments.filter(({ start }) => time >= start).at(-1) ?? scene.segments[0];
  if (!segment) return null;

  const u = segmentProgress(segment, time);
  const pose = poseAt(segment, u, size, scene.attacksRight);
  const top = arcHeight(segment, size, scene.attacksRight);
  const flying = top > 0 && segment.kind !== 'bounce';
  const grow = (flying ? 1 + (0.6 * pose.lift) / top : 1) * scale;
  const spin =
    segment.kind === 'kick' && u < 1 ? 0.35 + 0.65 * Math.abs(Math.cos(u * Math.PI * 7)) : 1;
  const angle = ballAngle(segment, u, size, scene.attacksRight);
  const stopped = time >= scene.stop;
  const opacity = stopped && scene.dimBall ? DIMMED : 1;
  const holder = holderAt(scene, time);
  const at = `translate(${pose.x.toFixed(1)},${pose.y.toFixed(1)})`;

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
      {holder && (
        <g transform={`${at} scale(${grow.toFixed(3)})`} opacity={opacity}>
          <circle r={RING_RADIUS} fill="none" stroke="#ffffff" strokeWidth={5.5} />
          <circle
            data-testid="replay-possession-ring"
            r={RING_RADIUS}
            fill="none"
            stroke={fieldColorOf(holder)}
            strokeWidth={2.5}
          />
        </g>
      )}
      <g
        data-testid="highlight-ball"
        transform={`${at} rotate(${angle.toFixed(1)}) scale(${(grow * spin).toFixed(3)},${grow.toFixed(3)})`}
        opacity={opacity}
      >
        <FootballShape />
      </g>
    </>
  );
}
