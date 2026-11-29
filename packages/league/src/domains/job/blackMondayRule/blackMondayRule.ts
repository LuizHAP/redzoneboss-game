import type { CoachFiringReason, JobGoal } from '@endzone/shared/types/job';

import { DISMISSAL } from '../jobThresholds/jobThresholds';

export interface BlackMondayInput {
  score: number;
  owner: number;
  goal: JobGoal;
}

export function blackMondayVerdict(input: BlackMondayInput): CoachFiringReason | null {
  if (input.score < DISMISSAL.BLACK_MONDAY_SCORE_UNDER) return 'job_score';
  const ownerExpected = input.goal === 'contend' || input.goal === 'playoffs';
  return ownerExpected && input.owner < DISMISSAL.BLACK_MONDAY_OWNER_UNDER ? 'owner' : null;
}
