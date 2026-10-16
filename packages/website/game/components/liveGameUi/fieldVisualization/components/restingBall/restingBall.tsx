import { FootballShape } from '../../../footballShape/footballShape';

import { fieldPercent } from '@game/lib/gamePlay/fieldScale';

/** The ball set at the line of scrimmage between snaps. */
export function RestingBall({ position }: { position: number }) {
  return (
    <svg
      data-testid="resting-ball"
      aria-hidden="true"
      width={18}
      height={12}
      viewBox="-9 -6 18 12"
      className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 scale-75 transition-[left] duration-500 motion-reduce:transition-none sm:scale-100"
      style={{ left: fieldPercent(position) }}
    >
      <FootballShape />
    </svg>
  );
}
