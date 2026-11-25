import { SCORING } from '@endzone/shared/constants/scoring.constants';
import type { PlayOutcome } from '@endzone/shared/types/simulation';

import type { fallbackExtraPoint } from './fallbackExtraPoint';

type ExtraPointResult = 'extra_point_good' | 'extra_point_missed' | 'extra_point_blocked';

export interface ExtraPointPlay {
  good: boolean;
  blocked: boolean;
  result: ExtraPointResult;
  description: string;
  points: number;
  missSide?: PlayOutcome['missSide'];
}

export function extraPointPlayOf(
  outcome: PlayOutcome | null,
  fallback: ReturnType<typeof fallbackExtraPoint> | null,
  kickedBy: string
): ExtraPointPlay {
  const good = outcome?.result === 'extra_point_good' || fallback?.good === true;
  const blocked = outcome?.result === 'extra_point_blocked' || fallback?.blocked === true;
  const missSide = outcome?.missSide ?? fallback?.missSide;
  const result: ExtraPointResult = good
    ? 'extra_point_good'
    : blocked
      ? 'extra_point_blocked'
      : 'extra_point_missed';
  const verdict = {
    extra_point_good: 'GOOD!',
    extra_point_missed: 'NO GOOD!',
    extra_point_blocked: 'BLOCKED',
  };
  return {
    good,
    blocked,
    result,
    description: `${kickedBy} extra point is ${verdict[result]}`,
    points: good ? SCORING.EXTRA_POINT : 0,
    ...(missSide === undefined ? {} : { missSide }),
  };
}
