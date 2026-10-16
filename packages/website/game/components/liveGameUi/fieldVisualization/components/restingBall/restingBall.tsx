import { FootballShape } from '../../../footballShape/footballShape';

import { fieldPercent } from '@game/lib/gamePlay/fieldScale';

interface RestingBallProps {
  position: number;
  /** The offense's color on the grass */
  color: string;
  /** The offense attacks the right end zone */
  attacksRight: boolean;
}

const RING_RADIUS = 11;
const ARROW_RIGHT = '18,-5 26,0 18,5';
const ARROW_LEFT = '-18,-5 -26,0 -18,5';

/**
 * The ball set at the line of scrimmage between snaps, ringed in the color of the team that has it,
 * with an arrow toward the end zone that team attacks.
 */
export function RestingBall({ position, color, attacksRight }: RestingBallProps) {
  return (
    <svg
      data-testid="resting-ball"
      aria-hidden="true"
      width={60}
      height={28}
      viewBox="-30 -14 60 28"
      className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 scale-75 transition-[left] duration-500 motion-reduce:transition-none sm:scale-100"
      style={{ left: fieldPercent(position) }}
    >
      <circle r={RING_RADIUS} fill="none" stroke="#ffffff" strokeWidth={5.5} />
      <circle
        data-testid="possession-ring"
        r={RING_RADIUS}
        fill="none"
        stroke={color}
        strokeWidth={2.5}
      />
      <polygon
        data-testid="possession-arrow"
        points={attacksRight ? ARROW_RIGHT : ARROW_LEFT}
        fill={color}
        stroke="#ffffff"
        strokeWidth={1.5}
        strokeLinejoin="round"
      />
      <FootballShape />
    </svg>
  );
}
