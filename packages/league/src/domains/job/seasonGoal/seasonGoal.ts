import type { JobGoal } from '@endzone/shared/types/job';

import { EXPECTED_WIN_RATE, GOAL_UP_TO_RANK, TEAM_COUNT } from '../jobThresholds/jobThresholds';

export function goalForRank(rank: number): JobGoal {
  if (rank <= GOAL_UP_TO_RANK.contend) return 'contend';
  if (rank <= GOAL_UP_TO_RANK.playoffs) return 'playoffs';
  if (rank <= GOAL_UP_TO_RANK.above_500) return 'above_500';
  return 'rebuild';
}

export function expectedWinRate(rank: number): number {
  const share = (rank - 1) / (TEAM_COUNT - 1);
  const rate = EXPECTED_WIN_RATE.BEST - share * (EXPECTED_WIN_RATE.BEST - EXPECTED_WIN_RATE.WORST);
  return Math.round(rate * 1000) / 1000;
}
