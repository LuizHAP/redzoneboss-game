import type { DismissalReason, JobGoal } from '@endzone/shared/types/job';

import { DISMISSAL } from '../jobThresholds/jobThresholds';

export interface DismissalInput {
  /** The week of the game just recorded */
  week: number;
  /** That week closes the regular season */
  closesRegularSeason: boolean;
  /** The job scores of the latest games, oldest first, the one just recorded last */
  recentScores: number[];
  owner: number;
  goal: JobGoal;
}

export function dismissalReason(input: DismissalInput): DismissalReason | null {
  const latest = input.recentScores.slice(-DISMISSAL.STREAK_GAMES);
  const onStreak =
    input.week > DISMISSAL.GRACE_WEEKS &&
    latest.length === DISMISSAL.STREAK_GAMES &&
    latest.every((score) => score < DISMISSAL.STREAK_SCORE_UNDER);
  if (onStreak) return 'losing_streak';

  if (!input.closesRegularSeason) return null;
  const score = input.recentScores.at(-1);
  if (score === undefined) return null;
  const ownerExpected = input.goal === 'contend' || input.goal === 'playoffs';
  const ownerLost = ownerExpected && input.owner < DISMISSAL.BLACK_MONDAY_OWNER_UNDER;
  return score < DISMISSAL.BLACK_MONDAY_SCORE_UNDER || ownerLost ? 'black_monday' : null;
}
